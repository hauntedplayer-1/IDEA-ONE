const {randomUUID} = require('node:crypto');
const Job = require('../models/GenerationJob');
const Artifact = require('../models/StudyArtifact');
const Lock = require('../models/GenerationLock');
const {generateArtifact} = require('../controllers/aiController');
function publicJob(job) { return {id:job._id,partial:job.partial,kind:job.input?.kind,status:job.status,progress:job.progress,message:job.message,errorStatus:job.errorStatus,createdAt:job.createdAt}; }
async function expireStale(userId) {
  const stale=await Job.find({userId,active:true,leaseUntil:{$lt:new Date()}});
  for(const job of stale) {
    const result=await Job.updateOne({_id:job._id,active:true,leaseUntil:{$lt:new Date()}},{$set:{status:'failed',active:false,message:'This generation was interrupted. Retry it to reuse completed page groups.',errorStatus:503}});
    if(result.modifiedCount) await Lock.deleteOne({userId,requestId:job.requestId});
  }
}
async function runJob(id,userId) {
  const worker=randomUUID();
  const job=await Job.findOneAndUpdate({_id:id,userId,status:'queued',active:true},{$set:{status:'running',worker,leaseUntil:new Date(Date.now()+120000)}},{new:true});
  if(!job)return;
  const query={_id:id,userId,worker,status:'running'};
  const heartbeat=setInterval(()=>Job.updateOne(query,{$set:{leaseUntil:new Date(Date.now()+120000)}}).catch(()=>{}),20000);
  heartbeat.unref();
  let code=200; let payload;
  try {
    const response={status(value){code=value;return this;},json(value){payload=value;return this;}};
    await generateArtifact({user:{uid:userId},body:job.input,onProgress:progress=>Job.updateOne(query,{$set:{progress,leaseUntil:new Date(Date.now()+120000)}})},response);
    if(payload?.success && payload.data?._id) await Job.updateOne(query,{$set:{status:'succeeded',active:false,artifactId:String(payload.data._id),partial:Boolean(payload.data.content?.source?.failedPages?.length),message:'Study material saved.'}});
    else await Job.updateOne(query,{$set:{status:'failed',active:false,message:payload?.message || 'Generation failed. Retry this request.',errorStatus:code}});
  } catch {
    await Job.updateOne(query,{$set:{status:'failed',active:false,message:'Generation was interrupted. Retry to reuse completed work.',errorStatus:503}}).catch(()=>{});
  } finally {clearInterval(heartbeat);}
}
function launch(job,userId) { if(job.status==='queued') runJob(job._id,userId).catch(error=>console.error('[ARIA] Job could not start',error.name)); }
async function jobResult(job,userId) {
  const view=publicJob(job);
  if(job.status==='succeeded') {
    const artifact=await Artifact.findOne({_id:job.artifactId,userId});
    if(artifact) view.artifact=artifact;
    else {view.status='failed';view.message='The generated item has been removed.';view.errorStatus=404;}
  }
  return view;
}
module.exports={publicJob,expireStale,launch,jobResult};
