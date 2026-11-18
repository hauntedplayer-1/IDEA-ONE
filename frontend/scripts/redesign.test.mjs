import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';
test('minimal navigation retains destinations and selected page; checkbox stays accessible',async()=>{const server=await createServer({optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false}});try{const {default:Rail}=await server.ssrLoadModule('/src/components/layout/Sidebar.jsx');const html=renderToStaticMarkup(React.createElement(Rail,{activeId:'flashcards',onNavigate:()=>{}}));for(const label of ['Dashboard','Kanban','Pinboard','Mind Maps','Flashcards','Diary','PDF Space'])assert.ok(html.includes(`aria-label="${label}"`));assert.match(html,/aria-label="Flashcards" aria-current="page"/);const {default:Checkbox}=await server.ssrLoadModule('/src/components/tools/Checkbox.jsx');const control=renderToStaticMarkup(React.createElement(Checkbox,{checked:true,onChange:()=>{},'aria-label':'Complete block'}));assert.match(control,/type="checkbox"/);assert.match(control,/checked=""/);assert.match(control,/aria-label="Complete block"/);}finally{await server.close();}});
