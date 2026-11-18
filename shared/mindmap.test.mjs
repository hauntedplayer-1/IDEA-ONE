import assert from 'node:assert/strict';
import { layoutTree, isDescendant } from '../backend/lib/mindmap.mjs';
const nodes = [
  {id:'root',parent:null,text:'Root',x:0,y:0},
  {id:'a',parent:'root',text:'A',x:0,y:0},
  {id:'b',parent:'root',text:'B',x:0,y:0},
  {id:'c',parent:'a',text:'C',x:0,y:0},
  {id:'d',parent:'a',text:'D',x:0,y:0},
];
const { layoutTree: frontendLayout } = await import('../frontend/src/lib/mindmap.mjs');
const result = layoutTree(nodes);
assert.deepEqual(frontendLayout(nodes), result, 'deployment copies must use the same layout');
assert.equal(new Set(result.map(n=>`${n.x},${n.y}`)).size, nodes.length);
assert.ok(result.find(n=>n.id==='a').x > result[0].x);
assert.equal(result.find(n=>n.id==='a').y, (result.find(n=>n.id==='c').y + result.find(n=>n.id==='d').y) / 2);
assert.equal(result.find(n=>n.id==='c').text,'C');
assert.equal(nodes[1].x,0,'layout must not mutate saved input');
assert.equal(isDescendant(nodes,'d','root'),true);
assert.equal(isDescendant(nodes,'root','d'),false);
assert.deepEqual(layoutTree([]),[]);
console.log('Tree layout: positions, parent centering, stable content, immutability, ancestry passed');
