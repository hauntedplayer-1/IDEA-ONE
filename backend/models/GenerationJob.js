const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  userId:{type:String,required:true},requestId:{type:String,required:true},
  input:{type:mongoose.Schema.Types.Mixed,required:true},
  status:{type:String,enum:['queued','running','succeeded','failed'],default:'queued'},
  partial:{type:Boolean,default:false},
  active:{type:Boolean,default:true},progress:mongoose.Schema.Types.Mixed,
  artifactId:String,message:String,errorStatus:Number,leaseUntil:Date,worker:String,
  expiresAt:{type:Date,index:{expires:0}},
},{timestamps:true});
schema.index({userId:1,requestId:1},{unique:true});
schema.index({userId:1,active:1},{unique:true,partialFilterExpression:{active:true}});
module.exports = mongoose.model('GenerationJob',schema);
