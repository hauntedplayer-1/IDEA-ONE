const test=require('node:test');
const assert=require('node:assert/strict');
const {readableText}=require('../lib/artifactText');
test('structured symbol definitions retain names, meanings, and units as readable text',()=>{
  const symbols=[{symbol:'C',meaning:'Capacitance',unit:'F'},{symbol:'V',meaning:'Potential difference',unit:'V'}];
  const text=readableText(symbols);assert.match(text,/Capacitance/);assert.match(text,/unit: F/);assert.doesNotMatch(text,/\[object Object\]/);
  assert.equal(readableText({a:'coefficient',x:{meaning:'root'}}),'a: coefficient; x: meaning: root');
  assert.equal(readableText(['Constant mass','Inertial frame']),'Constant mass; Inertial frame');
});
test('study text conversion stays bounded and preserves literal source characters',()=>{
  assert.equal(readableText(null),'');assert.equal(readableText('a'.repeat(2000)).length,1200);
  assert.equal(readableText('<script>untrusted</script>'),'<script>untrusted</script>');
  const nested={};nested.self=nested;assert.ok(readableText(nested).length<200);
});
