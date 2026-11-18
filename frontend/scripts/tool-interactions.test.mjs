import test,{after,before,afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createServer} from 'vite';
import React from 'react';
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost'});
globalThis.window=dom.window;globalThis.document=dom.window.document;
Object.defineProperty(globalThis,'navigator',{value:dom.window.navigator,configurable:true});
globalThis.HTMLElement=dom.window.HTMLElement;globalThis.IS_REACT_ACT_ENVIRONMENT=true;
const {render,screen,fireEvent,waitFor,cleanup,act}=await import('@testing-library/react');
let server,MapTool,CardTool,PinTool,hasPendingChanges;
before(async()=>{
  server=await createServer({server:{middlewareMode:true},plugins:[{name:'interaction-fixtures',enforce:'pre',transform(source,id){
    const path=id.replaceAll('\\','/');
    if(path.endsWith('/src/lib/api.js'))return `export const artifactApi={remove:(id)=>globalThis.__store.remove(id),update:(id,patch)=>globalThis.__store.update(id,patch),list:async()=>({data:{data:globalThis.__store.items}})};`;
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
  window.confirm=()=>true;fireEvent.click(screen.getByRole('button',{name:'Load saved version'}));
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
  window.confirm=()=>true;fireEvent.click(screen.getByRole('button',{name:'Load saved version'}));
  await waitFor(()=>assert.equal(screen.getByRole('textbox',{name:'Note'}).value,'Server note'));
  await waitFor(()=>assert.equal(hasPendingChanges(),false));
  assert.equal(screen.getByRole('combobox',{name:'Note size'}).value,'300');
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
