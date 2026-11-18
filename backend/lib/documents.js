const { PDFDocument } = require('pdf-lib');
const StudyDocument = require('../models/StudyDocument');
const fail = (status, message) => Object.assign(new Error(message), { status, publicMessage: message });
const MAX_BYTES = 15 * 1024 * 1024;
const TYPES = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif']);
function selectedPages(value, count, max = 12) {
  if (!value) {
    if (count > max) throw fail(400, `This document has ${count} pages. Select up to ${max} pages per request.`);
    return Array.from({length: count}, (_, i) => i + 1);
  }
  if (typeof value !== 'string' || value.length > 200) throw fail(400, 'Use page numbers such as 1-4, 7.');
  const pages = new Set();
  for (const token of value.split(',')) {
    const match = token.trim().match(/^(\d+)(?:-(\d+))?$/);
    if (!match) throw fail(400, 'Use page numbers such as 1-4, 7.');
    const first = Number(match[1]); const last = Number(match[2] || first);
    if (first < 1 || last < first || last > count || last - first + 1 > max) throw fail(400, `Choose valid pages between 1 and ${count}, up to ${max} at a time.`);
    for (let n = first; n <= last; n++) pages.add(n);
    if (pages.size > max) throw fail(400, `Select up to ${max} pages per request.`);
  }
  return [...pages].sort((a,b) => a-b);
}
async function decodeUpload(body) {
  if (!TYPES.has(body.mimeType) || typeof body.data !== 'string' || body.data.length > Math.ceil(MAX_BYTES * 4 / 3) + 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(body.data)) throw fail(400, 'Choose a supported file up to 15 MB.');
  const bytes = Buffer.from(body.data, 'base64');
  if (!bytes.length || bytes.length > MAX_BYTES) throw fail(400, 'Choose a supported file up to 15 MB.');
  let pageCount = 1;
  if (body.mimeType === 'application/pdf') {
    if (!bytes.subarray(0,1024).includes(Buffer.from('%PDF-'))) throw fail(400, 'The file is not a valid PDF.');
    try { pageCount = (await PDFDocument.load(bytes)).getPageCount(); }
    catch { throw fail(400, 'This PDF is encrypted or unreadable. Upload an unlocked copy.'); }
    if (!pageCount || pageCount > 1000) throw fail(400, 'Choose a PDF with 1–1000 pages.');
  } else {
    const valid = body.mimeType === 'image/png' ? bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
      : body.mimeType === 'image/jpeg' ? bytes[0] === 255 && bytes[1] === 216
      : body.mimeType === 'image/webp' ? bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP'
      : /^GIF8[79]a/.test(bytes.toString('ascii',0,6));
    if (!valid) throw fail(400, 'The image does not match its file type.');
  }
  return {bytes, pageCount};
}
function publicDocument(doc) { return { id: doc._id, name: doc.name, mimeType: doc.mimeType, pageCount: doc.pageCount, expiresAt: doc.expiresAt }; }
async function resolveSource(userId, body, ai) {
  if (!body.documentId) {
    if (!body.fileData) return null;
    const {bytes} = await decodeUpload(body.fileData);
    return {mimeType:body.fileData.mimeType,data:bytes.toString('base64')};
  }
  if (!/^[a-f0-9]{24}$/i.test(body.documentId)) throw fail(404, 'Document not found. Reattach your file.');
  const doc = await StudyDocument.findOne({_id: body.documentId, userId, expiresAt: {$gt: new Date()}}).select('+bytes');
  if (!doc) throw fail(410, 'This document expired or is unavailable. Reattach your file.');
  const pages = doc.mimeType === 'application/pdf' ? selectedPages(body.pages, doc.pageCount) : [1];
  const key = pages.join(',');
  let provider = doc.variants.find(item => item.key === key && item.expiresAt > new Date());
  if (!provider) {
    let bytes = doc.bytes;
    if (doc.mimeType === 'application/pdf') {
      const original = await PDFDocument.load(bytes); const subset = await PDFDocument.create();
      const copied = await subset.copyPages(original, pages.map(n => n - 1)); copied.forEach(page => subset.addPage(page)); bytes = await subset.save();
    }
    let uploaded = await ai.files.upload({file: new Blob([bytes], {type: doc.mimeType}), config: {mimeType: doc.mimeType, displayName: 'Idea-One study source'}});
    for (let n = 0; uploaded.state === 'PROCESSING' && n < 20; n++) { await new Promise(resolve => setTimeout(resolve, 1000)); uploaded = await ai.files.get({name: uploaded.name}); }
    if (uploaded.state === 'FAILED' || uploaded.state === 'PROCESSING' || !uploaded.uri) throw fail(502, 'The document could not be prepared. Try again or upload a clearer copy.');
    provider = {key, uri: uploaded.uri, name: uploaded.name, expiresAt: new Date(Date.now() + 23 * 60 * 60 * 1000)};
    await StudyDocument.updateOne({_id:doc._id,userId}, {$push:{variants:provider}});
  }
  return {mimeType:doc.mimeType, uri:provider.uri, documentId:String(doc._id), pages,
    pageNote: `Source document: ${doc.name}. The attached subset contains original physical PDF pages ${key}, in that order. Cite ORIGINAL physical page numbers, not the subset positions. Only claim coverage of these supplied pages. Mark uncertain readings; report unreadable/scanned pages explicitly.`};
}
function filePart(file) { return file.uri ? {fileData:{mimeType:file.mimeType,fileUri:file.uri}} : {inlineData:{mimeType:file.mimeType,data:file.data}}; }
module.exports = {fail, selectedPages, decodeUpload, publicDocument, resolveSource, filePart};
