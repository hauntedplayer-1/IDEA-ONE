const mongoose = require('mongoose');
const schema = new mongoose.Schema({userId:String,documentId:String,key:String,mode:String,payload:mongoose.Schema.Types.Mixed,expiresAt:{type:Date,index:{expires:0}}});
schema.index({userId:1,documentId:1,key:1,mode:1},{unique:true});
module.exports = mongoose.model('DocumentAnalysis',schema);
