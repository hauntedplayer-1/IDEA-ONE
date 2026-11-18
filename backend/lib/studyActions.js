const {fail,selectedPages} = require('./documents');
const StudyDocument = require('../models/StudyDocument');
const artifactTool = {
  name:'create_study_artifact',
  description:'Create and save a new visual mind map or flashcard deck ONLY when the user asks to create one. Do not call for explanations about maps/cards, hypothetical questions, quotations, or negated requests. Never claim something is saved before the application confirms it.',
  parameters:{type:'OBJECT',properties:{
    kind:{type:'STRING',enum:['mind-map','flashcard-deck']},
    prompt:{type:'STRING',description:'Self-contained creation request using the latest request and relevant conversation topic.'},
    source:{type:'STRING',enum:['topic','document'],description:'Use document only if the student selected an available current document as generation source.'},
    cardMode:{type:'STRING',enum:['formula','concept'],description:'For flashcards use concept when requested; otherwise formula for document formulas. Maps use concept.'},
  },required:['kind','prompt','source','cardMode']},
};
function parseAction(calls,hasDocument) {
  if(!calls?.length) return null;
  if(!Array.isArray(calls) || calls.length!==1 || calls[0].name!=='create_study_artifact') throw fail(502,'Aria could not choose one supported action. Use the Mind map or Flashcards shortcut.');
  const args=calls[0].args;
  if(!args || !['mind-map','flashcard-deck'].includes(args.kind) || typeof args.prompt!=='string' || !args.prompt.trim() || args.prompt.length>20000 || !['topic','document'].includes(args.source) || !['formula','concept'].includes(args.cardMode)) throw fail(502,'Aria returned an invalid study action. Use a generation shortcut instead.');
  if(args.source==='document' && !hasDocument) throw fail(400,'Select a current document as the generation source first.');
  return {kind:args.kind,prompt:args.prompt.trim(),source:args.source,cardMode:args.cardMode};
}
async function generationContext(userId,source) {
  if(!source?.documentId) return null;
  if(typeof source.documentId!=='string' || !/^[a-f0-9]{24}$/i.test(source.documentId)) throw fail(400,'Choose a valid current document.');
  const doc=await StudyDocument.findOne({_id:source.documentId,userId,expiresAt:{$gt:new Date()}}).select('name mimeType pageCount');
  if(!doc)throw fail(410,'The current document expired. Reattach it before generating material.');
  const pages=doc.mimeType==='application/pdf' ? (source.pages || doc.pageCount<=60 ? selectedPages(source.pages,doc.pageCount,60) : []) : [1];
  return {name:doc.name,pages,pageCount:doc.pageCount,pageSelectionRequired:!pages.length};
}
module.exports={artifactTool,parseAction,generationContext};
