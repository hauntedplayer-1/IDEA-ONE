const mongoose = require('mongoose');
const schema = new mongoose.Schema({userId:String,requestId:String,expiresAt:{type:Date,index:{expires:0}}});
schema.index({userId:1,requestId:1},{unique:true});
module.exports = mongoose.model('GenerationLock',schema);
