const mongoose = require('mongoose');
module.exports = mongoose.model('DocumentUploadLock',new mongoose.Schema({userId:{type:String,required:true,unique:true},expiresAt:{type:Date,index:{expires:0}}}));
