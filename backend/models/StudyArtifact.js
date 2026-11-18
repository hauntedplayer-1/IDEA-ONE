const mongoose = require("mongoose");

const studyArtifactSchema = new mongoose.Schema({
  userId: { type: String, required: true, index: true },
  kind: { type: String, enum: ["pinboard", "mind-map", "flashcard-deck"], required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  content: { type: mongoose.Schema.Types.Mixed, required: true },
  revision: { type: Number, default: 1 },
  requestId: { type: String, default: undefined },
}, { timestamps: true });

studyArtifactSchema.index({ userId: 1, kind: 1, updatedAt: -1 });
studyArtifactSchema.index({ userId: 1, requestId: 1 }, {
  unique: true,
  partialFilterExpression: { requestId: { $type: "string" } },
});
function validateContent(kind, content) {
  if (!content || typeof content !== "object" || Array.isArray(content) || JSON.stringify(content).length > 250000) return false;
  if (kind === "pinboard") return typeof content.text === "string" && content.text.length <= 10000 && [content.x, content.y].every(n => Number.isFinite(n) && Math.abs(n) <= Number.MAX_SAFE_INTEGER);
  if (kind === "flashcard-deck") return Array.isArray(content.cards) && content.cards.length <= 200 && content.cards.every(card => typeof card.id === "string" && typeof card.front === "string" && typeof card.back === "string");
  if (kind === "mind-map") {
    const nodes = content.nodes;
    if (!Array.isArray(nodes) || !nodes.length || nodes.length > 200) return false;
    const ids = new Set(nodes.map(node => node.id));
    if (ids.size !== nodes.length || nodes.filter(node => node.parent == null).length !== 1) return false;
    return nodes.every(node => {
      if (typeof node.id !== "string" || typeof node.text !== "string" || !Number.isFinite(node.x) || !Number.isFinite(node.y)) return false;
      const visited = new Set([node.id]); let parent = node.parent;
      while (parent != null) {
        if (!ids.has(parent) || visited.has(parent)) return false;
        visited.add(parent); parent = nodes.find(item => item.id === parent).parent;
      }
      return true;
    });
  }
  return false;
}
studyArtifactSchema.pre("validate", function () {
  if (!validateContent(this.kind, this.content)) this.invalidate("content", "Invalid study material. Check the content and try again.");
});
module.exports = mongoose.model("StudyArtifact", studyArtifactSchema);

module.exports.validateContent = validateContent;
