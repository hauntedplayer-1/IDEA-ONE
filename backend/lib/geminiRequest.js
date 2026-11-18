const {setTimeout:pause}=require('node:timers/promises');
const TRANSIENT=new Set([500,502,503,504]);
async function generateWithRetry(ai,request,{reserve=async()=>{},wait=pause,now=()=>performance.now(),random=Math.random,onRetry=(info)=>console.warn('[ARIA] Retrying temporary Gemini failure',info)}={}) {
  const started=now();let lastError;
  for(let attempt=0;attempt<3;attempt++) {
    const remaining=120000-(now()-started);
    if(remaining<=0)throw lastError || Object.assign(new Error('Gemini request timed out'),{status:504});
    await reserve();
    try {
      return await ai.models.generateContent({...request,config:{...request.config,httpOptions:{...request.config?.httpOptions,timeout:Math.min(90000,remaining),retryOptions:{attempts:1}}}});
    } catch(error) {
      lastError=error;
      if(!TRANSIENT.has(Number(error.status)) || attempt===2)throw error;
      const delay=1000*2**attempt+Math.floor(random()*250);
      if(now()-started+delay>=120000)throw error;
      onRetry({status:Number(error.status),attempt:attempt+2,delayMs:delay});await wait(delay);
    }
  }
  throw lastError;
}
module.exports={generateWithRetry};
