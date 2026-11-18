const router = require('express').Router();
const StudyDocument = require('../../models/StudyDocument');
const UploadLock = require('../../models/DocumentUploadLock');
const { decodeUpload, publicDocument, fail } = require('../../lib/documents');
router.post('/', async (req,res,next) => {
  let locked = false;
  try {
    try { await UploadLock.create({userId:req.user.uid,expiresAt:new Date(Date.now()+2*60*1000)}); locked = true; }
    catch(error) { if(error.code===11000) throw fail(409,'Another upload is being prepared. Try again in a moment.'); throw error; }
    const {bytes,pageCount} = await decodeUpload(req.body);
    if (await StudyDocument.countDocuments({userId:req.user.uid,expiresAt:{$gt:new Date()}}) >= 5) throw fail(429,'You have five active uploads. Remove an old document before uploading another.');
    const doc = await StudyDocument.create({userId:req.user.uid,name:String(req.body.name || 'Study document').slice(0,200),mimeType:req.body.mimeType,bytes,pageCount,expiresAt:new Date(Date.now()+24*60*60*1000)});
    res.status(201).json({success:true,data:publicDocument(doc)});
  } catch(error) { next(error); } finally { if(locked) await UploadLock.deleteOne({userId:req.user.uid}).catch(()=>{}); }
});
router.get('/', async(req,res,next) => {
  try { const docs = await StudyDocument.find({userId:req.user.uid,expiresAt:{$gt:new Date()}}).sort({createdAt:-1}); res.json({success:true,data:docs.map(publicDocument)}); }
  catch(error) { next(error); }
});
router.get('/:id/content', async(req,res,next) => {
  try { const doc = await StudyDocument.findOne({_id:req.params.id,userId:req.user.uid,expiresAt:{$gt:new Date()}}).select('+bytes'); if(!doc) throw fail(410,'This document expired. Reattach your file.'); res.set('Cache-Control','no-store'); res.type(doc.mimeType).send(doc.bytes); }
  catch(error) { next(error); }
});
router.delete('/:id', async(req,res,next) => {
  try { const doc = await StudyDocument.findOneAndDelete({_id:req.params.id,userId:req.user.uid}); if(!doc) throw fail(404,'Document not found.'); res.json({success:true}); }
  catch(error) { next(error); }
});
module.exports = router;
