const express = require("express");
const StudyArtifact = require("../../models/StudyArtifact");
const router = express.Router();
const kinds = new Set(["pinboard", "mind-map", "flashcard-deck"]);

router.get("/:kind", async (req, res, next) => {
  try {
    if (!kinds.has(req.params.kind)) return res.status(400).json({ success: false, message: "Invalid artifact type" });
    const items = await StudyArtifact.find({ userId: req.user.uid, kind: req.params.kind }).sort({ updatedAt: -1 }).lean();
    res.json({ success: true, data: items });
  } catch (error) { next(error); }
});

router.post("/", async (req, res, next) => {
  try {
    const { kind, title, content } = req.body;
    if (!kinds.has(kind) || typeof title !== "string" || !title.trim() || content == null) {
      return res.status(400).json({ success: false, message: "A valid type, title, and content are required" });
    }
    const item = await StudyArtifact.create({ userId: req.user.uid, kind, title: title.trim(), content });
    res.status(201).json({ success: true, data: item });
  } catch (error) { next(error); }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const { title, content, revision } = req.body;
    const existing = await StudyArtifact.findOne({ _id: req.params.id, userId: req.user.uid });
    if (!existing) return res.status(404).json({ success: false, message: "Item not found" });
    if (!Number.isInteger(revision) || !StudyArtifact.validateContent(existing.kind, content)) return res.status(400).json({ success: false, message: "Invalid study material or revision." });
    const item = await StudyArtifact.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.uid, revision },
      { $set: { title: String(title || "").trim(), content }, $inc: { revision: 1 } },
      { new: true, runValidators: true }
    );
    if (!item) return res.status(409).json({ success: false, message: "This item changed or was removed. Reload it before saving." });
    res.json({ success: true, data: item });
  } catch (error) { next(error); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const item = await StudyArtifact.findOneAndDelete({ _id: req.params.id, userId: req.user.uid });
    if (!item) return res.status(404).json({ success: false, message: "Item not found" });
    res.json({ success: true });
  } catch (error) { next(error); }
});

module.exports = router;
