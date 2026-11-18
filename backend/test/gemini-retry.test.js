const test=require('node:test');
const assert=require('node:assert/strict');
const {generateWithRetry}=require('../lib/geminiRequest');
const quiet={random:()=>0,onRetry:()=>{}};
test('temporary 503 errors back off and count each provider attempt',async()=>{
  let calls=0,charged=0;const waits=[];
  const ai={models:{generateContent:async request=>{
    assert.equal(request.config.httpOptions.retryOptions.attempts,1);assert.ok(request.config.httpOptions.timeout<=90000);
    if(++calls<3)throw Object.assign(new Error('unavailable'),{status:503});return {text:'saved material'};
  }}};
  const result=await generateWithRetry(ai,{model:'fixture',config:{responseMimeType:'application/json'}},{...quiet,reserve:async()=>{charged++;},wait:async ms=>waits.push(ms)});
  assert.equal(result.text,'saved material');assert.equal(charged,3);assert.deepEqual(waits,[1000,2000]);
});
test('persistent outage stops after three total attempts',async()=>{
  let calls=0;
  await assert.rejects(generateWithRetry({models:{generateContent:async()=>{calls++;throw Object.assign(new Error('busy'),{status:503});}}},{model:'fixture'},{...quiet,wait:async()=>{}}),error=>error.status===503);
  assert.equal(calls,3);
});
test('quota, authentication, and validation errors do not auto-retry',async()=>{
  for(const status of [400,401,403,429]){
    let calls=0;await assert.rejects(generateWithRetry({models:{generateContent:async()=>{calls++;throw Object.assign(new Error('rejected'),{status});}}},{},{...quiet,wait:async()=>assert.fail('must not wait')}));assert.equal(calls,1);
  }
});
test('application allowance blocks a retry before another provider request',async()=>{
  let charged=0,calls=0;
  await assert.rejects(generateWithRetry({models:{generateContent:async()=>{calls++;throw Object.assign(new Error('busy'),{status:503});}}},{},{...quiet,wait:async()=>{},reserve:async()=>{if(++charged===2)throw Object.assign(new Error('daily limit'),{status:429});}}),error=>error.status===429);
  assert.equal(calls,1);
});
test('the retry timeout shrinks to fit the overall time budget',async()=>{
  let clock=0,calls=0;
  await assert.rejects(generateWithRetry({models:{generateContent:async request=>{
    calls++;if(calls===1){clock=90000;throw Object.assign(new Error('busy'),{status:503});}
    assert.equal(request.config.httpOptions.timeout,29000);clock=120000;throw Object.assign(new Error('busy'),{status:503});
  }}},{},{...quiet,now:()=>clock,wait:async ms=>{clock+=ms;}}));assert.equal(calls,2);
});
