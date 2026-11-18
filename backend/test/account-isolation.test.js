const test=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const Artifact=require('../models/StudyArtifact');
const Document=require('../models/StudyDocument');
const Job=require('../models/GenerationJob');
const requireAuth=require('../middleware/auth');
const errorHandler=require('../middleware/errorHandler');

test('authenticated accounts cannot list, overwrite, remove, or retry another account\'s study material',async t=>{
  const realFetch=global.fetch;
  t.mock.method(global,'fetch',async(url,options)=>{
    if(String(url).includes('/auth/v1/user')){
      const owner={'Bearer token-a':'account-a','Bearer token-b':'account-b'}[options.headers.Authorization];
      return new Response(JSON.stringify(owner?{id:owner}:{error:'expired'}),{status:owner?200:401});
    }
    return realFetch(url,options);
  });
  const records=[];
  for(const userId of ['account-a','account-b'])for(const [kind,content] of [
    ['pinboard',{text:userId,x:10,y:20}],
    ['mind-map',{nodes:[{id:'root',text:userId,parent:null,x:10,y:20}]}],
    ['flashcard-deck',{cards:[{id:'one',front:userId,back:'Private answer'}]}],
  ])records.push(new Artifact({userId,kind,title:`${userId} ${kind}`,content}).toObject());
  const matches=(record,query)=>Object.entries(query).every(([key,value])=>key==='expiresAt'?record.expiresAt>value.$gt:key==='leaseUntil'?false:String(record[key])===String(value));
  t.mock.method(Artifact,'find',query=>({sort:()=>({lean:async()=>records.filter(record=>matches(record,query))})}));
  t.mock.method(Artifact,'findOne',async query=>records.find(record=>matches(record,query)) || null);
  t.mock.method(Artifact,'findOneAndUpdate',async(query,update)=>{
    const record=records.find(item=>matches(item,query));if(!record)return null;
    Object.assign(record,structuredClone(update.$set));record.revision+=update.$inc.revision;return record;
  });
  t.mock.method(Artifact,'findOneAndDelete',async query=>{
    const index=records.findIndex(record=>matches(record,query));return index<0?null:records.splice(index,1)[0];
  });
  t.mock.method(Artifact,'create',async body=>{const item=new Artifact(body);await item.validate();const record=item.toObject();records.push(record);return record;});
  const docs=['account-a','account-b'].map((userId,index)=>({_id:(index?'b':'a').repeat(24),userId,name:`${userId}.pdf`,bytes:Buffer.from(userId),mimeType:'application/pdf',pageCount:1,expiresAt:new Date(Date.now()+60000),variants:[{uri:'private-provider-uri'}]}));
  t.mock.method(Document,'find',query=>({sort:async()=>docs.filter(doc=>matches(doc,query))}));
  t.mock.method(Document,'findOne',query=>({select:async()=>docs.find(doc=>matches(doc,query)) || null}));
  t.mock.method(Document,'findOneAndDelete',async query=>{const index=docs.findIndex(doc=>matches(doc,query));return index<0?null:docs.splice(index,1)[0];});
  const jobs=['account-a','account-b'].map((userId,index)=>({_id:(index?'d':'c').repeat(24),userId,requestId:'same-id',input:{kind:'mind-map'},status:'succeeded',artifactId:String(records.find(record=>record.userId===userId && record.kind==='mind-map')._id)}));
  t.mock.method(Job,'find',query=>{const items=jobs.filter(job=>matches(job,query));return Object.assign(Promise.resolve(items),{sort:()=>({limit:async()=>items})});});
  t.mock.method(Job,'findOne',async query=>jobs.find(job=>matches(job,query)) || null);
  const app=express();app.use(express.json());app.use(requireAuth);
  app.use('/artifacts',require('../routes/study/artifacts'));
  app.use('/documents',require('../routes/study/documents'));
  app.use('/jobs',require('../routes/study/generationJobs'));app.use(errorHandler);
  const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
  t.after(async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));});
  const base=`http://127.0.0.1:${server.address().port}`;
  const request=(path,user='a',method='GET',body)=>fetch(base+path,{method,headers:{...(user?{Authorization:`Bearer token-${user}`} : {}),'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  assert.equal((await request('/artifacts/pinboard',null)).status,401);
  assert.equal((await request('/artifacts/pinboard','invalid')).status,401);
  for(const kind of ['pinboard','mind-map','flashcard-deck']){
    const own=records.find(record=>record.userId==='account-a' && record.kind===kind);
    const foreign=records.find(record=>record.userId==='account-b' && record.kind===kind);
    const listed=(await (await request(`/artifacts/${kind}`)).json()).data;
    assert.deepEqual(listed.map(item=>item.userId),['account-a']);
    const before=JSON.stringify(foreign);
    assert.equal((await request(`/artifacts/${foreign._id}`,'a','PATCH',{title:'Forged',content:own.content,revision:1,userId:'account-b'})).status,404);
    assert.equal((await request(`/artifacts/${foreign._id}`,'a','DELETE')).status,404);
    assert.equal(JSON.stringify(foreign),before);
    assert.equal((await request(`/artifacts/${own._id}`,'a','PATCH',{title:'My edit',content:own.content,revision:1})).status,200);
    assert.equal((await request(`/artifacts/${own._id}`,'a','PATCH',{title:'Stale edit',content:own.content,revision:1})).status,409);
    const created=await request('/artifacts','a','POST',{kind,title:'Owned by authenticated user',content:own.content,userId:'account-b'});
    assert.equal(created.status,201);assert.equal((await created.json()).data.userId,'account-a');
  }
  const listedDocs=await (await request('/documents')).json();assert.equal(listedDocs.data.length,1);
  assert.equal(JSON.stringify(listedDocs).includes('private-provider-uri'),false);assert.equal(listedDocs.data[0].bytes,undefined);
  assert.equal((await request(`/documents/${docs[1]._id}/content`)).status,410);
  assert.equal((await request(`/documents/${docs[1]._id}`,'a','DELETE')).status,404);
  assert.equal(await (await request(`/documents/${docs[0]._id}/content`)).text(),'account-a');
  assert.equal((await request(`/jobs/${jobs[1]._id}`)).status,404);
  assert.equal((await request(`/jobs/${jobs[1]._id}/retry`,'a','POST',{})).status,404);
  const ownJob=await (await request(`/jobs/${jobs[0]._id}`)).json();assert.equal(ownJob.data.artifact.userId,'account-a');
  const listedJobs=await (await request('/jobs')).json();assert.equal(listedJobs.data.length,1);
});
