const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  userId: {type:String, required:true}, day: {type:String, required:true},
  count: {type:Number, default:0}, expiresAt: {type:Date, required:true, index:{expires:0}},
});
schema.index({userId:1,day:1},{unique:true});
module.exports = mongoose.model('AIUsage',schema);
