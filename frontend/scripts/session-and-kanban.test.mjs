import test,{before,after,afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createServer} from 'vite';
import React from 'react';
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost'});
globalThis.window=dom.window;globalThis.document=dom.window.document;
globalThis.Element=dom.window.Element;globalThis.SVGElement=dom.window.SVGElement;globalThis.getComputedStyle=dom.window.getComputedStyle.bind(dom.window);
Object.defineProperty(globalThis,'navigator',{value:dom.window.navigator,configurable:true});
globalThis.HTMLElement=window.HTMLElement;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
window.PointerEvent=class extends window.MouseEvent{constructor(type,opts={}){super(type,opts);this.pointerId=opts.pointerId ?? 1;this.pointerType=opts.pointerType || 'touch';}};
window.HTMLElement.prototype.setPointerCapture=()=>{};
let frame=0;const frames=new Map();
globalThis.requestAnimationFrame=fn=>{frames.set(++frame,fn);return frame;};
globalThis.cancelAnimationFrame=id=>frames.delete(id);
const {render,renderHook,fireEvent,screen,waitFor,act,cleanup}=await import('@testing-library/react');
let server,useApi,useMutation,useWriter,Kanban,Schedule;
before(async()=>{
  server=await createServer({server:{middlewareMode:true,hmr:false},plugins:[{name:'session-fixtures',enforce:'pre',transform(source,id){
    const path=id.replaceAll('\\','/');
    if(path.endsWith('/src/lib/api.js'))return `export const artifactApi={update:(...args)=>globalThis.__client.update(...args)};export const timeblockApi={getBlocks:(...args)=>globalThis.__client.getBlocks(...args),updateBlock:(...args)=>globalThis.__client.updateBlock(...args)};export const kanbanApi={getBoards:()=>globalThis.__client.getBoards(),getBoard:id=>globalThis.__client.getBoard(id),updateTask:(...args)=>globalThis.__client.updateTask(...args)};`;
    if(path.endsWith('/src/context/ProductivityContext.jsx'))return `export const useProductivity=()=>({refreshTaskCounts:()=>{}});`;
  }}]});
  ({useApi,useMutation}=await server.ssrLoadModule('/src/hooks/useApi.js'));
  useWriter=(await server.ssrLoadModule('/src/hooks/useArtifactWriter.js')).default;
  Kanban=(await server.ssrLoadModule('/src/components/tools/KanbanBoard.jsx')).default;
  Schedule=(await server.ssrLoadModule('/src/components/tools/TimeBlocker.jsx')).default;
});
afterEach(()=>{cleanup();frames.clear();delete globalThis.__client;});
after(async()=>{await server?.close();dom.window.close();});
const deferred=()=>{let resolve;const promise=new Promise(done=>{resolve=done;});return {promise,resolve};};

test('late reads do not run callbacks or request again after the account workspace unmounts',async()=>{
  const late=deferred();let reads=0;let callbacks=0;
  const {result,unmount}=renderHook(()=>useApi(()=>{reads++;return late.promise;},[],{onSuccess:()=>callbacks++}));
  await waitFor(()=>assert.equal(reads,1));const refetch=result.current.refetch;unmount();
  await act(async()=>{late.resolve({data:{data:['private old account data']}});await late.promise;});
  assert.equal(callbacks,0);assert.equal(await refetch(),null);assert.equal(reads,1);
});
test('a superseded read cannot run a stale success callback',async()=>{
  const first=deferred();const second=deferred();let count=0;const callbacks=[];
  const {result}=renderHook(()=>useApi(()=>++count===1?first.promise:second.promise,[],{immediate:false,onSuccess:value=>callbacks.push(value)}));
  let older,newer;act(()=>{older=result.current.refetch();newer=result.current.refetch();});
  await act(async()=>{second.resolve({data:{data:'new'}});await newer;first.resolve({data:{data:'old'}});await older;});
  assert.equal(result.current.data,'new');assert.deepEqual(callbacks,['new']);
});
test('late mutations do not start follow-up work after sign-out unmount',async()=>{
  const late=deferred();let callbacks=0;let calls=0;
  const {result,unmount}=renderHook(()=>useMutation(()=>{calls++;return late.promise;},{onSuccess:()=>callbacks++}));
  let pending;act(()=>{pending=result.current.mutate();});const mutate=result.current.mutate;unmount();
  late.resolve({data:{data:'saved'}});await pending;assert.equal(callbacks,0);assert.equal(await mutate(),null);assert.equal(calls,1);
});
test('editor unmount aborts its current save and prevents queued writes, including in StrictMode',async()=>{
  let calls=0;let aborted=false;
  globalThis.__client={update:(id,patch,{signal})=>{calls++;return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>{aborted=true;reject(Object.assign(new Error('cancelled'),{name:'AbortError'}));},{once:true}));}};
  const {result,unmount}=renderHook(()=>useWriter(),{wrapper:React.StrictMode});
  const record={_id:'old-account-map',title:'Map',revision:1,content:{nodes:[]}};
  const first=result.current(record,{title:'Edit 1'});const queued=result.current(record,{title:'Edit 2'});
  const settled=Promise.allSettled([first,queued]);await waitFor(()=>assert.equal(calls,1));unmount();
  assert.equal(aborted,true);assert.equal((await settled).every(item=>item.status==='rejected'),true);assert.equal(calls,1);
});

async function openBoard(){
  const board={_id:'board',title:'QA board',columns:[{id:'todo',title:'To do',tasks:[{_id:'task',title:'QA task',priority:'high'}]},{id:'done',title:'Done',tasks:[]}]};
  const moves=[];
  globalThis.__client={getBoards:async()=>({data:{data:[{_id:'board',title:'QA board'}]}}),getBoard:async()=>({data:{data:structuredClone(board)}}),updateTask:async(boardId,taskId,patch)=>{
    moves.push({boardId,taskId,...patch});const origin=board.columns.find(column=>column.tasks.some(task=>task._id===taskId));const task=origin.tasks.splice(0,1)[0];task.completed=patch.newColumnId==='done';board.columns.find(column=>column.id===patch.newColumnId).tasks.push(task);return {data:{data:task}};
  }};
  const view=render(React.createElement(Kanban));
  const select=await screen.findByRole('combobox',{name:'Board'});fireEvent.click(select);fireEvent.click(await screen.findByRole('option',{name:'QA board'}));
  await screen.findByRole('button',{name:'Drag QA task to another column'});
  return {...view,board,moves};
}
test('native task drop preserves priority and cancellation does not move a task',async()=>{
  const {container,moves}=await openBoard();const handle=screen.getByRole('button',{name:'Drag QA task to another column'});
  const values=new Map();const dataTransfer={types:['application/x-idea-one-task'],setData:(key,value)=>values.set(key,value),getData:key=>values.get(key)};
  fireEvent.dragStart(handle,{dataTransfer});fireEvent.drop(container.querySelector('[data-kanban-column="done"]'),{dataTransfer});
  await waitFor(()=>assert.equal(moves.length,1));await waitFor(()=>assert.ok(container.querySelector('[data-kanban-column="done"]').textContent.includes('high priority')));
  fireEvent.pointerDown(screen.getByRole('button',{name:'Drag QA task to another column'}),{pointerType:'touch'});
  fireEvent.pointerCancel(screen.getByRole('button',{name:'Drag QA task to another column'}),{pointerType:'touch'});
  assert.equal(moves.length,1);
});
test('touch task drop scrolls near screen edges, saves the destination, and stops its frame loop',async()=>{
  const {container,moves}=await openBoard();const handle=screen.getByRole('button',{name:'Drag QA task to another column'});
  document.elementFromPoint=()=>container.querySelector('[data-kanban-column="done"]');const scrolls=[];window.scrollBy=(x,y)=>scrolls.push(y);
  fireEvent.pointerDown(handle,{pointerType:'touch',pointerId:9});
  fireEvent.pointerMove(handle,{pointerType:'touch',pointerId:9,clientX:100,clientY:window.innerHeight-5});
  assert.ok(scrolls.some(amount=>amount>0));assert.ok(frames.size>0);
  fireEvent.pointerUp(handle,{pointerType:'touch',pointerId:9});
  await waitFor(()=>assert.equal(moves.length,1));assert.equal(moves[0].newColumnId,'done');assert.equal(frames.size,0);
});

test('dashboard schedule edits validate time order and preserve completion and color',async()=>{
  const block={_id:'block',title:'Existing block',description:'Notes',startTime:'09:00',endTime:'10:00',category:'study',color:'#123456',completed:true};const writes=[];
  globalThis.__client={getBlocks:async()=>({data:{data:[structuredClone(block)]}}),updateBlock:async(id,patch)=>{writes.push({id,patch});Object.assign(block,patch);return {data:{data:block}};}};
  render(React.createElement(Schedule));fireEvent.click(await screen.findByRole('button',{name:'Edit Existing block'}));
  assert.equal(screen.getByLabelText('Schedule date').disabled,true);
  fireEvent.change(screen.getByLabelText('Block title'),{target:{value:'Corrected block'}});
  fireEvent.change(screen.getByLabelText('End time'),{target:{value:'08:00'}});
  assert.equal(screen.getByRole('button',{name:'Save block'}).disabled,true);assert.equal(writes.length,0);
  fireEvent.change(screen.getByLabelText('End time'),{target:{value:'11:00'}});
  fireEvent.click(screen.getByRole('button',{name:'Save block'}));
  await screen.findByRole('button',{name:'Edit Corrected block'});
  assert.equal(writes.length,1);assert.equal(writes[0].patch.color,'#123456');assert.equal(block.completed,true);assert.equal(block.endTime,'11:00');
  assert.equal(screen.getByLabelText('Schedule date').disabled,false);
});
