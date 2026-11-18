const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  name: { type: String, required: true, maxlength: 200 },
  mimeType: { type: String, required: true },
  bytes: { type: Buffer, required: true, select: false },
  pageCount: { type: Number, default: 1 },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  variants: [{ key: String, uri: String, name: String, expiresAt: Date }],
}, { timestamps: true });
module.exports = mongoose.model('StudyDocument', schema);
