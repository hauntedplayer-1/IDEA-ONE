const AIUsage = require('../models/AIUsage');
const {fail} = require('./documents');
function dailyLimit() { const n = Number(process.env.ARIA_DAILY_REQUEST_LIMIT || 20); return Number.isInteger(n) && n > 0 ? n : 20; }
async function reserveRequest(userId) {
  const day = new Date().toISOString().slice(0,10); const query = {userId,day};
  try { await AIUsage.updateOne(query,{$setOnInsert:{count:0,expiresAt:new Date(Date.now()+3*24*60*60*1000)}},{upsert:true}); }
  catch(error) { if(error.code !== 11000) throw error; }
  const usage = await AIUsage.findOneAndUpdate({...query,count:{$lt:dailyLimit()}},{$inc:{count:1}},{new:true});
  if(!usage) throw fail(429,`You have used today's ${dailyLimit()} Aria AI steps. A long document uses several steps. Your allowance resets at midnight UTC.`);
  return usage;
}
module.exports = {reserveRequest,dailyLimit};
