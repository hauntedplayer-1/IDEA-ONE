const test = require('node:test');
const assert = require('node:assert/strict');
const {PDFDocument} = require('pdf-lib');
const StudyDocument = require('../models/StudyDocument');
const AIUsage = require('../models/AIUsage');
const StudyArtifact = require('../models/StudyArtifact');
const GenerationLock = require('../models/GenerationLock');
const {selectedPages,decodeUpload,publicDocument,resolveSource} = require('../lib/documents');
const {reserveRequest} = require('../lib/aiBudget');
const {generateArtifact} = require('../controllers/aiController');

test('page ranges reject out-of-bounds, malformed, and excessive selections', () => {
  assert.deepEqual(selectedPages('3, 1-2, 2',5),[1,2,3]);
  for(const range of ['0','4-2','1-13','x','6']) assert.throws(()=>selectedPages(range,5));
  assert.throws(()=>selectedPages('',100));
  assert.deepEqual(selectedPages('',2),[1,2]);
});
test('actual PDF upload parsing and physical page subset', async t => {
  const pdf = await PDFDocument.create(); for(let n=1;n<=4;n++) pdf.addPage([100+n,200]);
  const bytes = await pdf.save();
  const decoded = await decodeUpload({mimeType:'application/pdf',data:Buffer.from(bytes).toString('base64')});
  assert.equal(decoded.pageCount,4);
  await assert.rejects(decodeUpload({mimeType:'application/pdf',data:Buffer.from('not a pdf').toString('base64')}));
  await assert.rejects(decodeUpload({mimeType:'image/png',data:Buffer.from('not an image').toString('base64')}));
  const doc = {_id:'a'.repeat(24),name:'Source',mimeType:'application/pdf',bytes:decoded.bytes,pageCount:4,expiresAt:new Date(Date.now()+100000),variants:[]};
  t.mock.method(StudyDocument,'findOne', query => {
    assert.equal(query.userId,'owner'); assert.ok(query.expiresAt.$gt instanceof Date);
    return {select:async()=>doc};
  });
  t.mock.method(StudyDocument,'updateOne',async(query,update)=>{doc.variants.push(update.$push.variants);});
  let uploads=0;
  const ai={files:{upload:async({file})=>{
    uploads++; const selected=await PDFDocument.load(await file.arrayBuffer());
    assert.deepEqual(selected.getPages().map(page=>page.getWidth()),[101,103]);
    return {uri:'provider-private-uri',name:'files/private',state:'ACTIVE'};
  }}};
  const source = await resolveSource('owner',{documentId:doc._id,pages:'3,1'},ai);
  assert.deepEqual(source.pages,[1,3]);
  assert.match(source.pageNote,/original physical PDF pages 1,3/);
  await resolveSource('owner',{documentId:doc._id,pages:'1,3'},ai);
  assert.equal(uploads,1,'same selection reuses provider upload');
  const publicData=publicDocument(doc);
  assert.equal(publicData.bytes,undefined); assert.equal(publicData.variants,undefined);
});
test('unowned or expired document fails before provider upload',async t=>{
  t.mock.method(StudyDocument,'findOne',query=>{assert.equal(query.userId,'other-account');return {select:async()=>null};});
  await assert.rejects(resolveSource('other-account',{documentId:'b'.repeat(24)},{}),error=>error.status===410);
  await assert.rejects(resolveSource('owner',{fileData:{uri:'forged',mimeType:'application/pdf'}},{}),error=>error.status===400);
});
test('allowance uses a conditional atomic increment under concurrent requests',async t=>{
  let count=0;
  t.mock.method(AIUsage,'updateOne',async()=>({}));
  t.mock.method(AIUsage,'findOneAndUpdate',async(query,update)=>{
    assert.equal(update.$inc.count,1); assert.equal(typeof query.day,'string');
    if(count>=query.count.$lt)return null;
    return {count:++count};
  });
  const old=process.env.ARIA_DAILY_REQUEST_LIMIT; process.env.ARIA_DAILY_REQUEST_LIMIT='3';
  try {
    const results=await Promise.allSettled(Array.from({length:8},()=>reserveRequest('owner')));
    assert.equal(results.filter(item=>item.status==='fulfilled').length,3);
    assert.equal(results.filter(item=>item.status==='rejected' && item.reason.status===429).length,5);
  } finally { if(old===undefined) delete process.env.ARIA_DAILY_REQUEST_LIMIT; else process.env.ARIA_DAILY_REQUEST_LIMIT=old; }
});
test('saved generation retries return existing item without invoking provider',async t=>{
  t.mock.method(StudyArtifact,'findOne',async query=>{assert.deepEqual(query,{userId:'owner',requestId:'retry-id'});return {_id:'saved',title:'Map'};});
  const res={json(body){this.body=body;return this;},status(code){this.code=code;return this;}};
  await generateArtifact({user:{uid:'owner'},body:{kind:'mind-map',prompt:'Create map',requestId:'retry-id'}},res);
  assert.equal(res.body.reused,true); assert.equal(res.body.data._id,'saved');
});
test('duplicate in-flight generation returns a conflict and preserves its lock',async t=>{
  t.mock.method(StudyArtifact,'findOne',async()=>null);
  t.mock.method(GenerationLock,'create',async()=>{throw Object.assign(new Error('duplicate'),{code:11000});});
  t.mock.method(GenerationLock,'deleteOne',async()=>{assert.fail('must not delete another requests lock');});
  const old=process.env.GEMINI_API_KEY; process.env.GEMINI_API_KEY='test-only-not-a-real-key';
  try {
    const res={json(body){this.body=body;return this;},status(code){this.code=code;return this;}};
    await generateArtifact({user:{uid:'owner'},body:{kind:'mind-map',prompt:'Create map',requestId:'pending'}},res);
    assert.equal(res.code,409); assert.match(res.body.message,/still generating/);
  } finally {if(old===undefined) delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=old;}
});
