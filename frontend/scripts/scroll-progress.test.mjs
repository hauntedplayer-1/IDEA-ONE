import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {measureScroll,isReadingScroller} from '../src/lib/scrollProgress.mjs';
test('reading progress uses the active pane and clamps overscroll',()=>{
 assert.deepEqual(measureScroll({scrollHeight:1000,scrollTop:250},500),{percent:50,overflow:true});
 assert.deepEqual(measureScroll({scrollHeight:1000,scrollTop:900},500),{percent:100,overflow:true});
 assert.deepEqual(measureScroll({scrollHeight:1000,scrollTop:-30},500),{percent:0,overflow:true});
 assert.deepEqual(measureScroll({scrollHeight:100,scrollTop:0},500),{percent:0,overflow:false});
});
test('canvas panning and input scrolling do not take over reading progress',()=>{
 const {document}=new JSDOM('<div class="mindmap-canvas"><div id="map"></div></div><div class="pinboard-surface"><div id="note"></div></div><textarea></textarea><div class="chat-log"></div>').window;
 for(const selector of ['#map','#note','textarea'])assert.equal(isReadingScroller(document.querySelector(selector)),false);
 assert.equal(isReadingScroller(document.querySelector('.chat-log')),true);
});
