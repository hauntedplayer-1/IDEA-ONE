const mongoose = require("mongoose");

const studyArtifactSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  kind: { type: String, enum: ["pinboard", "mind-map", "flashcard-deck"], required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  content: { type: mongoose.Schema.Types.Mixed, required: true },
  revision: { type: Number, default: 1 },
}, { timestamps: true });

studyArtifactSchema.index({ userId: 1, kind: 1, updatedAt: -1 });
module.exports = mongoose.model("StudyArtifact", studyArtifactSchema);
