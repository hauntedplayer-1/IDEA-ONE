const test=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const Board=require('../models/KanbanBoard');
const routes=require('../routes/study/kanban');

test('task movement preserves priority, updates completion, and checks ownership/destination',async t=>{
  const board=new Board({userId:'owner',title:'Study',columns:[{id:'todo',title:'To do',tasks:[{title:'Read chapter',priority:'high'}]},{id:'done',title:'Done',tasks:[]}]});
  const taskId=String(board.columns[0].tasks[0]._id);
  t.mock.method(Board,'findOne',async query=>query.userId==='owner' && String(query._id)===String(board._id)?board:null);
  t.mock.method(board,'save',async()=>board);
  const app=express();app.use(express.json());app.use((req,res,next)=>{req.user={uid:req.get('x-test-user') || 'owner'};next();});app.use('/kanban',routes);
  const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
  try {
    const url=`http://127.0.0.1:${server.address().port}/kanban/${board._id}/tasks/${taskId}`;
    const patch=(newColumnId,user='owner')=>fetch(url,{method:'PATCH',headers:{'Content-Type':'application/json','x-test-user':user},body:JSON.stringify({newColumnId})});
    assert.equal((await patch('missing')).status,400);assert.equal(board.columns[0].tasks.length,1);
    assert.equal((await patch('done','another-user')).status,404);assert.equal(board.columns[0].tasks.length,1);
    const result=await patch('done');assert.equal(result.status,200);
    assert.equal(board.columns[0].tasks.length,0);assert.equal(board.columns[1].tasks[0].priority,'high');assert.equal(board.columns[1].tasks[0].completed,true);
    assert.equal((await patch('todo')).status,200);assert.equal(board.columns[0].tasks[0].priority,'high');assert.equal(board.columns[0].tasks[0].completed,false);
  } finally {server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
