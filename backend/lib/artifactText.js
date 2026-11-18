// Model output may use strings, symbol maps, or arrays of definition objects.
// Preserve those definitions as readable text instead of coercing objects to strings.
function readableText(value, limit=1200) {
  function format(item,depth=0) {
    if(item==null || depth>5)return '';
    if(typeof item!=='object')return String(item);
    if(Array.isArray(item))return item.slice(0,50).map(part=>format(part,depth+1)).filter(Boolean).join('; ');
    return Object.entries(item).slice(0,30).map(([key,part])=>{
      const text=format(part,depth+1);return text?`${key}: ${text}`:'';
    }).filter(Boolean).join('; ');
  }
  return format(value).trim().slice(0,limit);
}
module.exports={readableText};
