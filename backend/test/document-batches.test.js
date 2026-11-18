const test=require('node:test');
const assert=require('node:assert/strict');
const {PDFDocument}=require('pdf-lib');
const Document=require('../models/StudyDocument');
const Analysis=require('../models/DocumentAnalysis');
const Usage=require('../models/AIUsage');
const Job=require('../models/GenerationJob');
const Artifact=require('../models/StudyArtifact');
const Lock=require('../models/GenerationLock');
const {pageGroups,normalizeAnalysis,analyzeDocument}=require('../lib/documentBatches');
const {jobResult,expireStale}=require('../lib/generationJobs');

test('bounded groups and normalized page citations',()=>{
  assert.deepEqual(pageGroups([1,2,3,4,5],2),[[1,2],[3,4],[5]]);
  const result=normalizeAnalysis({formulas:[{equation:'x',page:99}],processedPages:[1,99],unreadablePages:[2,2]},[1,2],'formulas');
  assert.equal(result.formulas[0].page,null);assert.equal(result.formulas[0].uncertain,true);
  assert.deepEqual(result.processedPages,[1]);assert.deepEqual(result.unreadablePages,[2]);
  assert.throws(()=>normalizeAnalysis({formulas:'invalid'},[1],'formulas'));
  const structured=normalizeAnalysis({formulas:[{equation:'E',symbols:[{symbol:'C',meaning:'capacitance'}],conditions:['ideal capacitor'],page:1}]},[1],'formulas');
  assert.match(structured.formulas[0].symbols,/capacitance/);assert.equal(structured.formulas[0].conditions,'ideal capacitor');
});
test('failed groups are explicit and retries reuse completed analysis',async t=>{
  const pdf=await PDFDocument.create();for(let i=1;i<=36;i++)pdf.addPage([100+i,200]);
  const doc={_id:'a'.repeat(24),name:'chapter',mimeType:'application/pdf',bytes:Buffer.from(await pdf.save()),pageCount:36,variants:[]};
  t.mock.method(Document,'findOne',query=>{assert.equal(query.userId,'owner');return {select:async()=>doc};});
  t.mock.method(Document,'updateOne',async(query,update)=>{doc.variants.push(update.$push.variants);});
  const cache=new Map([['1,2,3,4,5,6,7,8,9,10,11,12',{formulas:[{equation:'E1',page:1}],processedPages:[1],unreadablePages:[],coverage:'group one'}]]);
  t.mock.method(Analysis,'findOne',async query=>{assert.equal(query.userId,'owner');return cache.has(query.key)?{payload:cache.get(query.key)}:null;});
  t.mock.method(Analysis,'findOneAndUpdate',async(query,update)=>{cache.set(query.key,update.$set.payload);});
  let charged=0;t.mock.method(Usage,'updateOne',async()=>({}));t.mock.method(Usage,'findOneAndUpdate',async()=>({count:++charged}));
  const sources=new Map();let calls=0;let failMiddle=true;
  const ai={files:{upload:async({file})=>{
    const subset=await PDFDocument.load(await file.arrayBuffer());const pages=subset.getPages().map(page=>page.getWidth()-100);const uri='source-'+pages[0];sources.set(uri,pages);return {uri,name:uri,state:'ACTIVE'};
  }},models:{generateContent:async({contents})=>{
    calls++;const pages=sources.get(contents[0].parts[0].fileData.fileUri);
    if(failMiddle && pages[0]===13)throw Object.assign(new Error('provider failed'),{status:400});
    return {text:JSON.stringify({formulas:[{equation:'E'+pages[0],page:pages[0]}],processedPages:pages,unreadablePages:[],coverage:'returned group'})};
  }}};
  const input={userId:'owner',body:{documentId:doc._id,pages:'1-36'},ai,model:'fixture',kind:'flashcard-deck'};
  const first=await analyzeDocument(input);
  assert.deepEqual(first.source.failedPages,Array.from({length:12},(_,i)=>i+13));
  assert.equal(first.source.analyzedPages.length,24);assert.equal(calls,2);assert.equal(charged,2);
  failMiddle=false;const retry=await analyzeDocument(input);
  assert.deepEqual(retry.source.failedPages,[]);assert.equal(retry.source.analyzedPages.length,36);
  assert.equal(calls,3,'only the missing group calls Gemini on retry');assert.equal(charged,3);
  assert.deepEqual(retry.analysis.formulas.map(item=>item.page),[1,13,25]);
});
test('job results scope artifact lookup to the current owner',async t=>{
  t.mock.method(Artifact,'findOne',async query=>{assert.equal(query.userId,'owner');assert.equal(query._id,'artifact');return null;});
  const result=await jobResult({_id:'job',input:{kind:'mind-map'},status:'succeeded',artifactId:'artifact'},'owner');
  assert.equal(result.status,'failed');assert.equal(result.artifact,undefined);
});
test('a heartbeat-renewed job does not lose its generation lock during stale cleanup',async t=>{
  t.mock.method(Job,'find',async query=>{assert.equal(query.userId,'owner');return [{_id:'job',requestId:'request'}];});
  t.mock.method(Job,'updateOne',async query=>{assert.ok(query.leaseUntil.$lt instanceof Date);return {modifiedCount:0};});
  t.mock.method(Lock,'deleteOne',async()=>{assert.fail('renewed job lock must remain');});
  await expireStale('owner');
});

test('PDF analysis preserves exhausted provider outages instead of disguising them as unreadable pages',async t=>{
  const doc={_id:'a'.repeat(24),mimeType:'application/pdf',pageCount:1,name:'source',variants:[{key:'1',uri:'fixture',expiresAt:new Date(Date.now()+60000)}]};
  t.mock.method(Document,'findOne',()=>({select:async()=>doc}));
  t.mock.method(Analysis,'findOne',async()=>null);
  t.mock.method(Usage,'updateOne',async()=>({}));t.mock.method(Usage,'findOneAndUpdate',async()=>({count:1}));
  let attempts=0;const ai={models:{generateContent:async()=>{attempts++;throw Object.assign(new Error('Provider busy'),{status:503});}}};
  await assert.rejects(analyzeDocument({userId:'owner',body:{documentId:doc._id},ai,model:'fixture',kind:'flashcard-deck'}),error=>error.status===503);
  assert.equal(attempts,3);
});
