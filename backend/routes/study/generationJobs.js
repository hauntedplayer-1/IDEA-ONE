const router=require('express').Router();
const {randomUUID}=require('node:crypto');
const Job=require('../../models/GenerationJob');
const {fail}=require('../../lib/documents');
const {publicJob,expireStale,launch,jobResult}=require('../../lib/generationJobs');
router.post('/',async(req,res,next)=>{
  try {
    const {kind,prompt,requestId,documentId,pages}=req.body;
    const cardMode=req.body.cardMode || 'formula';
    if(!['formula','concept'].includes(cardMode) || !['mind-map','flashcard-deck'].includes(kind) || typeof prompt!=='string' || !prompt.trim() || prompt.length>20000 || typeof requestId!=='string' || !requestId || requestId.length>100 || (documentId && !/^[a-f0-9]{24}$/i.test(documentId)) || (pages && (typeof pages!=='string' || pages.length>200))) throw fail(400,'Choose a valid topic, source, and generation request.');
    await expireStale(req.user.uid);
    let job=await Job.findOne({userId:req.user.uid,requestId});
    if(job?.status==='failed') job=await Job.findOneAndUpdate({_id:job._id,status:'failed'},{$set:{status:'queued',active:true,leaseUntil:new Date(Date.now()+120000),message:'Retrying generation',progress:null}},{new:true});
    if(!job) job=await Job.create({userId:req.user.uid,requestId,input:{kind,prompt,requestId,documentId,pages,cardMode},leaseUntil:new Date(Date.now()+120000),expiresAt:new Date(Date.now()+7*24*60*60*1000)});
    launch(job,req.user.uid);res.status(202).json({success:true,data:await jobResult(job,req.user.uid)});
  } catch(error) {
    if(error.code===11000) {
      const same=await Job.findOne({userId:req.user.uid,requestId:req.body.requestId});
      if(same && same.status!=='failed') return res.status(202).json({success:true,data:await jobResult(same,req.user.uid)});
      return res.status(409).json({success:false,message:'Another generation is already running. Open recent generations to follow it.'});
    }
    next(error);
  }
});
router.get('/',async(req,res,next)=>{
  try {await expireStale(req.user.uid);const jobs=await Job.find({userId:req.user.uid}).sort({createdAt:-1}).limit(10);jobs.forEach(job=>launch(job,req.user.uid));res.json({success:true,data:jobs.map(publicJob)});}catch(error){next(error);}
});
router.post('/:id/retry',async(req,res,next)=>{
  try {
    await expireStale(req.user.uid);
    let job=await Job.findOne({_id:req.params.id,userId:req.user.uid});if(!job)throw fail(404,'Generation not found.');
    if(job.status==='succeeded' && job.partial) {
      const requestId=randomUUID();
      job=await Job.create({userId:req.user.uid,requestId,input:{...job.input,requestId},leaseUntil:new Date(Date.now()+120000),expiresAt:new Date(Date.now()+7*24*60*60*1000)});
    }
    if(job.status==='failed') job=await Job.findOneAndUpdate({_id:job._id,userId:req.user.uid,status:'failed'},{$set:{status:'queued',active:true,leaseUntil:new Date(Date.now()+120000),message:'Retrying generation',progress:null}},{new:true});
    if(!job)throw fail(409,'This generation changed. Open it again.');
    launch(job,req.user.uid);res.status(202).json({success:true,data:await jobResult(job,req.user.uid)});
  }catch(error){if(error.code===11000)return res.status(409).json({success:false,message:'Another generation is already running.'});next(error);}
});
router.get('/:id',async(req,res,next)=>{
  try {await expireStale(req.user.uid);const job=await Job.findOne({_id:req.params.id,userId:req.user.uid});if(!job)throw fail(404,'Generation not found.');launch(job,req.user.uid);res.json({success:true,data:await jobResult(job,req.user.uid)});}catch(error){next(error);}
});
module.exports=router;
