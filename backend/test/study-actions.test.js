const test=require('node:test');
const assert=require('node:assert/strict');
const {artifactTool,parseAction,generationContext}=require('../lib/studyActions');
const Document=require('../models/StudyDocument');
const {normalizeAnalysis,analyzeDocument}=require('../lib/documentBatches');
const Analysis=require('../models/DocumentAnalysis');

test('ordinary text responses carry no creation action',()=>{
  assert.equal(parseAction(undefined,false),null);assert.equal(parseAction([],true),null);
  assert.match(artifactTool.description,/negated requests/);
});
test('only supported validated tool arguments can become an action',()=>{
  const args={kind:'mind-map',prompt:'Dijkstra algorithm',source:'topic',cardMode:'concept',userId:'other',documentId:'forged'};
  assert.deepEqual(parseAction([{name:'create_study_artifact',args}],false),{kind:'mind-map',prompt:'Dijkstra algorithm',source:'topic',cardMode:'concept'});
  for(const changes of [{kind:'delete-all'},{prompt:''},{source:'private-file'},{cardMode:'unknown'}])assert.throws(()=>parseAction([{name:'create_study_artifact',args:{...args,...changes}}],true));
  assert.throws(()=>parseAction([{name:'create_study_artifact',args:{...args,source:'document'}}],false));
  assert.throws(()=>parseAction([{name:'unknown',args}],true));
  assert.throws(()=>parseAction([{name:'create_study_artifact',args},{name:'create_study_artifact',args}],true));
});
test('source metadata checks ownership and does not pretend to read a long PDF',async t=>{
  t.mock.method(Document,'findOne',query=>{
    assert.equal(query.userId,'owner');assert.ok(query.expiresAt.$gt instanceof Date);
    return {select:async()=>({name:'Long PDF',mimeType:'application/pdf',pageCount:100})};
  });
  const meta=await generationContext('owner',{documentId:'a'.repeat(24)});
  assert.equal(meta.pageSelectionRequired,true);assert.deepEqual(meta.pages,[]);assert.equal(meta.bytes,undefined);
  const chapter=await generationContext('owner',{documentId:'a'.repeat(24),pages:'13-24'});
  assert.equal(chapter.pages.length,12);assert.equal(chapter.pages[0],13);
});
test('concept cards use a separate concepts cache rather than equation extraction',async t=>{
  t.mock.method(Document,'findOne',()=>({select:async()=>({_id:'a'.repeat(24),mimeType:'application/pdf',pageCount:2})}));
  t.mock.method(Analysis,'findOne',async query=>{
    assert.equal(query.mode,'concepts');return {payload:{concepts:[{topic:'Cell membrane',explanation:'Selective barrier',page:1}],processedPages:[1,2],unreadablePages:[],coverage:'concepts read'}};
  });
  const result=await analyzeDocument({userId:'owner',body:{documentId:'a'.repeat(24)},ai:{},model:'fixture',kind:'flashcard-deck',cardMode:'concept'});
  assert.equal(result.analysis.concepts[0].topic,'Cell membrane');assert.equal(result.analysis.formulas,undefined);
  assert.equal(normalizeAnalysis({concepts:[{topic:'X',page:99}]},[1],'concepts').concepts[0].uncertain,true);
});
