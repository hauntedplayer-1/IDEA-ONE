import test from 'node:test';
import assert from 'node:assert/strict';
import {createArtifactWriter} from '../src/lib/artifactWriter.mjs';
const record={_id:'artifact',title:'Map',content:{value:0},revision:1};

test('closing an editor cancels its queued saves before another request starts',async()=>{
  let release;let calls=0;
  const write=createArtifactWriter(async(id,patch)=>{calls++;await new Promise(resolve=>{release=resolve;});return {data:{data:{...record,...patch,revision:2}}};});
  const first=write(record,{content:{value:1}});await Promise.resolve();
  const queued=write(record,{content:{value:2}});const cancelled=assert.rejects(queued,{name:'AbortError'});
  write.cancel();release();await first;await cancelled;assert.equal(calls,1);
});

test('queued edits form a single revision chain and retain later metadata',async()=>{
  const calls=[];
  const write=createArtifactWriter(async(id,patch)=>{calls.push(patch);await Promise.resolve();return {data:{data:{_id:id,...patch,revision:patch.revision+1}}};});
  await Promise.all([write(record,{content:{value:1}}),write(record,{title:'Renamed'}),write(record,{content:{value:2}})]);
  assert.deepEqual(calls.map(call=>call.revision),[1,2,3]);
  assert.deepEqual(calls[1].content,{value:1});assert.equal(calls[2].title,'Renamed');
});
test('failed edits block queued overwrites; explicit transient retry uses the same revision',async()=>{
  let calls=0;
  const write=createArtifactWriter(async(id,patch)=>{if(++calls===1)throw new Error('offline');return {data:{data:{...record,...patch,revision:patch.revision+1}}};});
  const results=await Promise.allSettled([write(record,{content:{value:1}}),write(record,{content:{value:2}})]);
  assert.equal(results.every(result=>result.status==='rejected'),true);assert.equal(calls,1);
  const saved=await write(record,{content:{value:3}},{retry:true});assert.equal(saved.revision,2);assert.equal(saved.content.value,3);
});
test('revision conflicts cannot silently overwrite a newer server version',async()=>{
  let calls=0;
  const write=createArtifactWriter(async(id,patch)=>{calls++;if(patch.revision===1)throw Object.assign(new Error('conflict'),{status:409});return {data:{data:{...record,...patch,revision:patch.revision+1}}};});
  await assert.rejects(write(record,{content:{value:1}}));
  await assert.rejects(write(record,{content:{value:2}},{retry:true}),error=>error.status===409);
  assert.equal(calls,1,'retry must not send a conflicting write');
  write.reset({...record,revision:5});const saved=await write({...record,revision:5},{content:{value:3}});
  assert.equal(saved.revision,6);
});
test('an in-flight save cannot be reset underneath its pending queue',async()=>{
  let release;
  const write=createArtifactWriter(async(id,patch)=>{await new Promise(resolve=>{release=resolve;});return {data:{data:{...record,...patch,revision:2}}};});
  const pending=write(record,{content:{value:1}});await Promise.resolve();
  assert.throws(()=>write.reset(record),/current save/);release();await pending;assert.doesNotThrow(()=>write.reset({...record,revision:2}));
});
