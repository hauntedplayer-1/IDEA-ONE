import test,{after,before,afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createServer} from 'vite';
import React from 'react';
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost'});
globalThis.window=dom.window;globalThis.document=dom.window.document;
globalThis.Element=dom.window.Element;globalThis.SVGElement=dom.window.SVGElement;globalThis.getComputedStyle=dom.window.getComputedStyle.bind(dom.window);
globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
Object.defineProperty(globalThis,'navigator',{value:dom.window.navigator,configurable:true});
dom.window.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};dom.window.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');};
globalThis.HTMLElement=dom.window.HTMLElement;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
window.PointerEvent=class extends window.MouseEvent {constructor(type,options={}){super(type,options);this.pointerId=options.pointerId ?? 1;this.pointerType=options.pointerType || 'touch';}};
window.HTMLElement.prototype.setPointerCapture=()=>{};
const {render,screen,fireEvent,waitFor,cleanup,act}=await import('@testing-library/react');
let server,MapTool,CardTool,PinTool,hasPendingChanges;
before(async()=>{
  server=await createServer({server:{middlewareMode:true,hmr:false},plugins:[{name:'interaction-fixtures',enforce:'pre',transform(source,id){
    const path=id.replaceAll('\\','/');
    if(path.endsWith('/src/lib/api.js'))return `export const artifactApi={create:body=>globalThis.__store.create(body),remove:(id)=>globalThis.__store.remove(id),update:(id,patch)=>globalThis.__store.update(id,patch),list:async()=>({data:{data:globalThis.__store.items}})};`;
    if(path.endsWith('/src/hooks/useApi.js'))return `import {useState,useEffect} from 'react';export function useApi(fn,deps=[],options={}){const store=globalThis.__store;const [data,setData]=useState(structuredClone(store.items));const refetch=async()=>{const items=structuredClone(store.items);setData(items);options.onSuccess?.(items);return items;};useEffect(()=>{Promise.resolve().then(refetch);},deps);store.refresh=refetch;return {data,loading:false,error:null,refetch};}`;
  }}]});
  MapTool=(await server.ssrLoadModule('/src/components/tools/MindMaps.jsx')).default;
  CardTool=(await server.ssrLoadModule('/src/components/tools/Flashcards.jsx')).default;
  PinTool=(await server.ssrLoadModule('/src/components/tools/Pinboard.jsx')).default;
  ({hasPendingChanges}=await server.ssrLoadModule('/src/lib/pendingChanges.js'));
});
afterEach(()=>{cleanup();delete globalThis.__store;});
after(async()=>{await server?.close();dom.window.close();});
function storeFor(item){
  const store={items:[item],calls:[],failure:null,delay:null,async update(id,patch){
    store.calls.push(structuredClone(patch));if(store.delay)await store.delay;if(store.failure)throw store.failure;
    const current=store.items.find(record=>record._id===id);
    if(current.revision!==patch.revision)throw Object.assign(new Error('Changed elsewhere'),{status:409});
    Object.assign(current,structuredClone(patch),{revision:patch.revision+1});return {data:{data:structuredClone(current)}};
  }};globalThis.__store=store;return store;
}
test('text undo preserves earlier edits while saves are queued',async()=>{
  const store=storeFor({_id:'map',kind:'mind-map',title:'Map',revision:1,content:{nodes:[{id:'root',text:'Original',notes:'',parent:null,x:60,y:60}]}});
  let release;store.delay=new Promise(resolve=>{release=resolve;});
  render(React.createElement(MapTool));await waitFor(()=>assert.equal(screen.getByRole('combobox',{name:'Choose a mind map'}).value,'map'));
  const idea=screen.getByRole('textbox',{name:'Mind map idea'});
  fireEvent.focus(idea);fireEvent.change(idea,{target:{value:'Edited'}});fireEvent.blur(idea);
  const notes=screen.getByRole('textbox',{name:'Supporting notes'});
  fireEvent.focus(notes);fireEvent.change(notes,{target:{value:'Second edit'}});fireEvent.blur(notes);
  fireEvent.click(screen.getByRole('button',{name:'Undo'}));
  assert.equal(screen.getByRole('textbox',{name:'Mind map idea'}).value,'Edited');
  assert.equal(screen.getByRole('textbox',{name:'Supporting notes'}).value,'');
  await act(async()=>{store.delay=null;release();});
  await waitFor(()=>assert.equal(store.items[0].revision,4));
  assert.equal(store.items[0].content.nodes[0].text,'Edited');assert.equal(store.items[0].content.nodes[0].notes,'');
  fireEvent.click(screen.getByRole('button',{name:'Redo'}));
  await waitFor(()=>assert.equal(store.items[0].content.nodes[0].notes,'Second edit'));
});
test('failed deck edits survive refresh/deletion and block leaving until explicit recovery',async()=>{
  const store=storeFor({_id:'deck',kind:'flashcard-deck',title:'Deck',revision:1,content:{cards:[{id:'card',front:'Original',back:'Answer',formula:''}]}});
  store.failure=Object.assign(new Error('Changed elsewhere'),{status:409});
  render(React.createElement(CardTool));await waitFor(()=>assert.equal(screen.getByRole('combobox',{name:'Choose a flashcard deck'}).value,'deck'));
  fireEvent.click(screen.getByRole('button',{name:'Edit deck'}));
  const question=screen.getByRole('textbox',{name:'Question'});fireEvent.change(question,{target:{value:'Keep my edits'}});fireEvent.blur(question);
  await screen.findByRole('button',{name:'Download edits'});assert.equal(hasPendingChanges(),true);
  const unload=new window.Event('beforeunload',{cancelable:true});window.dispatchEvent(unload);assert.equal(unload.defaultPrevented,true);
  store.items=[];await act(async()=>{await store.refresh();});
  assert.equal(screen.getByRole('textbox',{name:'Question'}).value,'Keep my edits','remote deletion must not hide the local draft');
  store.items=[{_id:'deck',kind:'flashcard-deck',title:'Deck',revision:5,content:{cards:[{id:'card',front:'Server edit',back:'Answer',formula:''}]}}];
  fireEvent.click(screen.getByRole('button',{name:'Load saved version'}));
  fireEvent.click(await screen.findByRole('button',{name:'Continue anyway'}));
  await waitFor(()=>assert.equal(screen.getByRole('textbox',{name:'Question'}).value,'Server edit'));
  await waitFor(()=>assert.equal(hasPendingChanges(),false));
  store.failure=null;fireEvent.change(screen.getByRole('textbox',{name:'Question'}),{target:{value:'New edit'}});fireEvent.blur(screen.getByRole('textbox',{name:'Question'}));
  await waitFor(()=>assert.equal(store.items[0].revision,6));assert.equal(store.items[0].content.cards[0].front,'New edit');
});

test('pinboard conflict recovery restores saved text and clears pending changes',async()=>{
  const store=storeFor({_id:'note',kind:'pinboard',title:'Note',revision:1,content:{text:'Original',x:40,y:40,color:'#f6d66b',width:210,height:200}});
  store.failure=Object.assign(new Error('Changed elsewhere'),{status:409});
  render(React.createElement(PinTool));
  const note=screen.getByRole('textbox',{name:'Note'});fireEvent.change(note,{target:{value:'Local note edit'}});fireEvent.blur(note);
  await screen.findByRole('button',{name:'Download edits'});assert.equal(hasPendingChanges(),true);
  store.items[0]={...store.items[0],revision:4,content:{...store.items[0].content,text:'Server note',width:300,height:270}};
  fireEvent.click(screen.getByRole('button',{name:'Load saved version'}));
  fireEvent.click(await screen.findByRole('button',{name:'Continue anyway'}));
  await waitFor(()=>assert.equal(screen.getByRole('textbox',{name:'Note'}).value,'Server note'));
  await waitFor(()=>assert.equal(hasPendingChanges(),false));
  assert.equal(screen.queryByRole('combobox',{name:'Note size'}),null);assert.equal(screen.getByRole('textbox',{name:'Note'}).closest('article').style.width,'280px');
});

test('selecting an overlapping note brings it forward using bounded CSS layers',async()=>{
  const now=Date.now();
  const store=storeFor({_id:'first',kind:'pinboard',title:'Note',revision:1,content:{text:'First',x:40,y:40,z:now-2000,color:'#f6d66b'}});
  store.items.push({_id:'second',kind:'pinboard',title:'Note',revision:1,content:{text:'Second',x:45,y:45,z:now-1000,color:'#f6d66b'}});
  const {container}=render(React.createElement(PinTool));
  assert.deepEqual([...container.querySelectorAll('article')].map(note=>note.style.zIndex),['1','2']);
  fireEvent.pointerDown(screen.getAllByRole('textbox',{name:'Note'})[0]);
  await waitFor(()=>assert.equal(container.querySelectorAll('article')[0].style.zIndex,'2'));
  assert.equal(container.querySelectorAll('article')[1].style.zIndex,'1');
  await waitFor(()=>assert.equal(store.items[0].revision,2));
});

test('deleting a note waits for its queued save and leaves no stale save error',async()=>{
  const store=storeFor({_id:'note',kind:'pinboard',title:'Note',revision:1,content:{text:'Original',x:40,y:40,z:1,color:'#f6d66b'}});
  let release;store.delay=new Promise(resolve=>{release=resolve;});let deleted=false;
  store.remove=async()=>{assert.equal(store.items[0].revision,2);deleted=true;store.items=[];return {data:{success:true}};};
  render(React.createElement(PinTool));
  const note=screen.getByRole('textbox',{name:'Note'});fireEvent.change(note,{target:{value:'Edited'}});fireEvent.blur(note);
  fireEvent.click(screen.getByRole('button',{name:'Remove note'}));assert.equal(deleted,false);
  await act(async()=>{store.delay=null;release();});
  await waitFor(()=>assert.equal(deleted,true));
  await waitFor(()=>assert.equal(screen.queryByRole('textbox',{name:'Note'}),null));
  assert.equal(screen.queryByRole('button',{name:'Download edits'}),null);assert.equal(hasPendingChanges(),false);
});

test('touch note dragging uses board coordinates at zoom and cancellation restores position',async()=>{
  const store=storeFor({_id:'note',kind:'pinboard',title:'Note',revision:1,content:{text:'Touch note',x:40,y:50,z:1,color:'#f6d66b'}});
  const {container}=render(React.createElement(PinTool));
  fireEvent.change(screen.getByRole('slider'),{target:{value:'0.5'}});
  const handle=screen.getByRole('button',{name:'Drag note'});
  fireEvent.pointerDown(handle,{clientX:10,clientY:20,pointerId:7});
  fireEvent.pointerMove(handle,{clientX:40,clientY:60,pointerId:7});
  fireEvent.pointerUp(handle,{clientX:50,clientY:70,pointerId:7});
  await waitFor(()=>assert.equal(store.items[0].content.x,120));assert.equal(store.items[0].content.y,150);
  fireEvent.pointerDown(handle,{clientX:0,clientY:0,pointerId:8});
  fireEvent.pointerMove(handle,{clientX:60,clientY:60,pointerId:8});
  fireEvent.pointerCancel(handle,{pointerId:8});
  assert.equal(container.querySelector('article').style.left,'120px');
  assert.equal(container.querySelector('article').style.top,'150px');
  await waitFor(()=>assert.equal(hasPendingChanges(),false));
  assert.equal(store.items[0].content.x,120);
});

test('touch map dragging saves the release point, supports undo, and cancels cleanly',async()=>{
  const store=storeFor({_id:'map',kind:'mind-map',title:'Map',revision:1,content:{nodes:[{id:'root',text:'Topic',parent:null,x:60,y:60}]}});
  render(React.createElement(MapTool));await waitFor(()=>assert.equal(screen.getByRole('combobox',{name:'Choose a mind map'}).value,'map'));
  const handle=screen.getByRole('button',{name:'Move Topic'});
  fireEvent.pointerDown(handle,{clientX:10,clientY:10,pointerId:7});
  fireEvent.pointerMove(handle,{clientX:30,clientY:40,pointerId:7});
  fireEvent.pointerUp(handle,{clientX:50,clientY:60,pointerId:7});
  await waitFor(()=>assert.equal(store.items[0].content.nodes[0].x,100));assert.equal(store.items[0].content.nodes[0].y,110);
  fireEvent.click(screen.getByRole('button',{name:'Undo'}));
  await waitFor(()=>assert.equal(store.items[0].content.nodes[0].x,60));
  fireEvent.pointerDown(handle,{clientX:0,clientY:0,pointerId:8});
  fireEvent.pointerMove(handle,{clientX:100,clientY:100,pointerId:8});
  fireEvent.pointerCancel(handle,{pointerId:8});
  assert.equal(handle.closest('article').style.left,'60px');assert.equal(hasPendingChanges(),false);
});

test('manual map creation and renaming stay in the workspace and preserve content',async()=>{
  const store=storeFor({_id:'old',title:'Old map',kind:'mind-map',revision:1,content:{nodes:[{id:'root',text:'Original',parent:null,x:60,y:60}]}});
  store.create=async body=>{const item={...structuredClone(body),_id:'new-map',revision:1};store.items.push(item);return {data:{data:item}};};
  render(React.createElement(MapTool));fireEvent.click(screen.getByRole('button',{name:'New map'}));
  fireEvent.change(screen.getByRole('textbox',{name:'Name your mind map'}),{target:{value:'  Manual QA  '}});
  fireEvent.click(screen.getByRole('button',{name:'Save name'}));
  await waitFor(()=>assert.equal(screen.getByRole('combobox',{name:'Choose a mind map'}).value,'new-map'));
  assert.equal(screen.getByRole('textbox',{name:'Mind map idea'}).value,'Manual QA');
  fireEvent.click(screen.getByRole('button',{name:'Rename',hidden:true}));
  fireEvent.change(screen.getByRole('textbox',{name:'Rename mind map'}),{target:{value:'Renamed QA'}});
  fireEvent.click(screen.getByRole('button',{name:'Save name'}));
  await waitFor(()=>assert.equal(store.items[1].title,'Renamed QA'));
  assert.equal(store.items[1].content.nodes[0].text,'Manual QA');
});

test('failed deck creation retains the entered name and supports retry without a browser prompt',async()=>{
  const store=storeFor({_id:'old',title:'Old deck',kind:'flashcard-deck',revision:1,content:{cards:[]}});let calls=0;
  store.create=async body=>{if(++calls===1)throw new Error('Save unavailable');const item={...structuredClone(body),_id:'new-deck',revision:1};store.items.push(item);return {data:{data:item}};};
  render(React.createElement(CardTool));fireEvent.click(screen.getByRole('button',{name:'New deck'}));
  fireEvent.change(screen.getByRole('textbox',{name:'Name your flashcard deck'}),{target:{value:'My manual deck'}});
  fireEvent.click(screen.getByRole('button',{name:'Save name'}));
  await screen.findByRole('alert');assert.equal(screen.getByRole('textbox',{name:'Name your flashcard deck'}).value,'My manual deck');
  fireEvent.click(screen.getByRole('button',{name:'Save name'}));
  await waitFor(()=>assert.equal(screen.getByRole('combobox',{name:'Choose a flashcard deck'}).value,'new-deck'));
  assert.equal(screen.getByRole('textbox',{name:'Question'}).value,'Question');assert.equal(store.items[1].title,'My manual deck');
});
test('in-page confirmation keeps editing by default and supports explicit continue',async()=>{
 const {confirmAction}=await server.ssrLoadModule('/src/lib/confirmAction.js');
 const first=confirmAction('Discard a local draft?');
 const stay=await screen.findByRole('button',{name:'Keep editing'});assert.equal(document.activeElement,stay);fireEvent.click(stay);assert.equal(await first,false);
 const next=confirmAction('Continue with this action?');fireEvent.click(await screen.findByRole('button',{name:'Continue anyway'}));assert.equal(await next,true);assert.equal(document.querySelector('dialog'),null);
});
test('timer menu supports keyboard choice and date calendar emits the chosen ISO date',async()=>{
 const {default:Menu}=await server.ssrLoadModule('/src/components/tools/SmoothSelect.jsx');let selected;
 render(React.createElement(Menu,{label:'Timer preset',value:'focus',onChange:value=>{selected=value;},options:[{value:'focus',label:'Focus'},{value:'sprint',label:'Sprint'}]}));
 const trigger=screen.getByRole('button',{name:'Timer preset'});fireEvent.keyDown(trigger,{key:'ArrowDown'});await screen.findByRole('listbox');fireEvent.click(screen.getByRole('option',{name:'Sprint'}));assert.equal(selected,'sprint');assert.equal(document.activeElement,trigger);cleanup();
 const {default:DateField}=await server.ssrLoadModule('/src/components/tools/DateField.jsx');let date;
 render(React.createElement(DateField,{value:'2026-11-19','aria-label':'Schedule date',onChange:event=>{date=event.target.value;}}));fireEvent.click(screen.getByRole('button',{name:'Open calendar'}));fireEvent.click(screen.getByRole('button',{name:'2026-11-23'}));assert.equal(date,'2026-11-23');assert.equal(screen.queryByRole('group',{name:'Choose date'}),null);
});
test('pinboard view pans without scrollbars and saves notes into negative world coordinates',async()=>{
 const store=storeFor({_id:'note',kind:'pinboard',title:'Note',revision:1,content:{text:'World note',x:40,y:50,z:1,color:'#f6d66b'}});
 const {container}=render(React.createElement(PinTool));const board=screen.getByRole('generic',{name:'Pinboard canvas'});
 fireEvent.pointerDown(board,{clientX:20,clientY:30,button:0,pointerId:10});fireEvent.pointerMove(board,{clientX:180,clientY:230,pointerId:10});fireEvent.pointerUp(board,{clientX:200,clientY:250,pointerId:10});
 assert.match(container.querySelector('.pinboard-world').style.transform,/translate\(180px, 220px\)/);
 fireEvent.wheel(board,{deltaX:600,deltaY:800});assert.match(container.querySelector('.pinboard-world').style.transform,/translate\(-420px, -580px\)/);
 const handle=screen.getByRole('button',{name:'Drag note'});fireEvent.pointerDown(handle,{clientX:100,clientY:100,pointerId:11});fireEvent.pointerUp(handle,{clientX:-100,clientY:-100,pointerId:11});
 await waitFor(()=>assert.equal(store.items[0].content.x,-160));assert.equal(store.items[0].content.y,-150);
});
test('calendar top layer supports month navigation and dates at the end of the month',async()=>{
 const {default:DateField}=await server.ssrLoadModule('/src/components/tools/DateField.jsx');let date;
 render(React.createElement(DateField,{value:'2026-11-19',onChange:e=>{date=e.target.value;}}));fireEvent.click(screen.getByRole('button',{name:'Open calendar'}));
 assert.ok(screen.getByRole('dialog',{name:'Calendar'}).hasAttribute('open'));fireEvent.click(screen.getByRole('button',{name:'Next month'}));fireEvent.click(screen.getByRole('button',{name:'2026-12-29'}));assert.equal(date,'2026-12-29');
 fireEvent.click(screen.getByRole('button',{name:'Open calendar'}));fireEvent.click(screen.getByRole('button',{name:'Previous month'}));fireEvent.click(screen.getByRole('button',{name:'2026-10-28'}));assert.equal(date,'2026-10-28');
});
test('pinboard drift settles and stops when a new interaction begins',async()=>{
 storeFor({_id:'note',kind:'pinboard',title:'Note',revision:1,content:{text:'Note',x:40,y:50,z:1,color:'#f6d66b'}});
 const frames=new Map();let id=0;const oldRequest=globalThis.requestAnimationFrame,oldCancel=globalThis.cancelAnimationFrame;
 globalThis.requestAnimationFrame=fn=>{frames.set(++id,fn);return id;};globalThis.cancelAnimationFrame=id=>frames.delete(id);
 try{const {container}=render(React.createElement(PinTool));const board=screen.getByRole('generic',{name:'Pinboard canvas'});
 fireEvent.pointerDown(board,{clientX:0,clientY:0,button:0,pointerId:12});fireEvent.pointerMove(board,{clientX:80,clientY:40,pointerId:12});fireEvent.pointerUp(board,{clientX:80,clientY:40,pointerId:12});
 const release=container.querySelector('.pinboard-world').style.transform;assert.equal(frames.size,1);
 for(let time=0;time<800&&frames.size;time+=16){const queued=[...frames.values()];frames.clear();await act(async()=>queued.forEach(fn=>fn(time)));}
 assert.notEqual(container.querySelector('.pinboard-world').style.transform,release);assert.equal(frames.size,0);
 fireEvent.pointerDown(board,{clientX:0,clientY:0,button:0,pointerId:13});fireEvent.pointerMove(board,{clientX:40,clientY:20,pointerId:13});fireEvent.pointerUp(board,{clientX:40,clientY:20,pointerId:13});assert.equal(frames.size,1);fireEvent.wheel(board,{deltaY:10});assert.equal(frames.size,0);
 cleanup();}finally{globalThis.requestAnimationFrame=oldRequest;globalThis.cancelAnimationFrame=oldCancel;}
});
test('mind-map canvas pans with drift and wheel input without moving saved nodes',async()=>{
 const store=storeFor({_id:'map',kind:'mind-map',title:'Map',revision:1,content:{nodes:[{id:'root',text:'Topic',parent:null,x:60,y:60}]}});
 const frames=new Map();let id=0;const oldRequest=globalThis.requestAnimationFrame,oldCancel=globalThis.cancelAnimationFrame;
 globalThis.requestAnimationFrame=fn=>{frames.set(++id,fn);return id;};globalThis.cancelAnimationFrame=id=>frames.delete(id);
 try{const {container}=render(React.createElement(MapTool));const board=screen.getByLabelText('Mind map editor');fireEvent.pointerDown(board,{clientX:0,clientY:0,pointerId:20});fireEvent.pointerMove(board,{clientX:100,clientY:80,pointerId:20});fireEvent.pointerUp(board,{clientX:100,clientY:80,pointerId:20});
 assert.equal(frames.size,1);const world=container.querySelector('[data-map-background]');const initial=world.style.transform;
 for(let time=0;time<800&&frames.size;time+=16){const queue=[...frames.values()];frames.clear();await act(async()=>queue.forEach(fn=>fn(time)));}assert.notEqual(world.style.transform,initial);assert.equal(frames.size,0);
 const before=world.style.transform;fireEvent.wheel(board,{deltaX:60,deltaY:50});assert.notEqual(world.style.transform,before);assert.equal(store.items[0].content.nodes[0].x,60);assert.equal(store.items[0].revision,1);cleanup();}finally{globalThis.requestAnimationFrame=oldRequest;globalThis.cancelAnimationFrame=oldCancel;}
});
test('mind-map touchpad pinch zooms around the pointer and preserves saved geometry',async()=>{
 const store=storeFor({_id:'map',kind:'mind-map',title:'Map',revision:1,content:{nodes:[{id:'root',text:'Topic',parent:null,x:60,y:60}]}});
 const {container}=render(React.createElement(MapTool));const board=screen.getByLabelText('Mind map editor');board.getBoundingClientRect=()=>({left:0,top:0,width:800,height:600});
 fireEvent.wheel(board,{ctrlKey:true,deltaY:Math.log(2)*100,clientX:200,clientY:150});
 const zoom=screen.getByRole('slider');assert.ok(Math.abs(Number(zoom.value)-.5)<.001);assert.match(container.querySelector('[data-map-background]').style.transform,/translate\(100px,\s*75px\)/);
 fireEvent.wheel(board,{ctrlKey:true,deltaY:-Math.log(2)*100,clientX:200,clientY:150});assert.ok(Math.abs(Number(zoom.value)-1)<.001);assert.match(container.querySelector('[data-map-background]').style.transform,/translate\(0px(?:,\s*0px)?\)/);
 assert.equal(store.items[0].revision,1);assert.equal(store.items[0].content.nodes[0].x,60);
});
