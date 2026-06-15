const express   = require("express");
const router    = express.Router();
const TimeBlock = require("../../models/TimeBlock");

// ─── GET all blocks (optionally filter by date) ───────────────
// GET /api/study/timeblocks?date=YYYY-MM-DD
router.get("/", async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.date) {
      const day   = new Date(req.query.date);
      const next  = new Date(day); next.setDate(next.getDate() + 1);
      filter.date = { $gte: day, $lt: next };
    }
    const blocks = await TimeBlock.find(filter).sort({ date: 1, startTime: 1 });
    res.json({ success: true, data: blocks });
  } catch (err) { next(err); }
});

// ─── GET single block ─────────────────────────────────────────
// GET /api/study/timeblocks/:id
router.get("/:id", async (req, res, next) => {
  try {
    const block = await TimeBlock.findById(req.params.id);
    if (!block) return res.status(404).json({ success: false, message: "Block not found" });
    res.json({ success: true, data: block });
  } catch (err) { next(err); }
});

// ─── CREATE block ─────────────────────────────────────────────
// POST /api/study/timeblocks
router.post("/", async (req, res, next) => {
  try {
    const { date, startTime, endTime, title, description, color, category } = req.body;

    if (!title?.trim()) {
      return res.status(400).json({ success: false, message: "title is required" });
    }
    if (!date) {
      return res.status(400).json({ success: false, message: "date is required" });
    }

    const day = new Date(date);
    day.setUTCHours(0, 0, 0, 0);

    const normalizeTime = (value) => String(value || "").slice(0, 5);

    const block = await TimeBlock.create({
      date: day,
      title: title.trim(),
      description: description?.trim() || "",
      startTime: normalizeTime(startTime),
      endTime: normalizeTime(endTime),
      color: color || "#7c6af7",
      category: category || "study",
    });
    res.status(201).json({ success: true, data: block });
  } catch (err) { next(err); }
});

// ─── UPDATE block ─────────────────────────────────────────────
// PATCH /api/study/timeblocks/:id
router.patch("/:id", async (req, res, next) => {
  try {
    const block = await TimeBlock.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!block) return res.status(404).json({ success: false, message: "Block not found" });
    res.json({ success: true, data: block });
  } catch (err) { next(err); }
});

// ─── DELETE block ─────────────────────────────────────────────
// DELETE /api/study/timeblocks/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const block = await TimeBlock.findByIdAndDelete(req.params.id);
    if (!block) return res.status(404).json({ success: false, message: "Block not found" });
    res.json({ success: true, message: "Time block deleted" });
  } catch (err) { next(err); }
});

// ─── TOGGLE completion ────────────────────────────────────────
// PATCH /api/study/timeblocks/:id/toggle
router.patch("/:id/toggle", async (req, res, next) => {
  try {
    const block = await TimeBlock.findById(req.params.id);
    if (!block) return res.status(404).json({ success: false, message: "Block not found" });
    block.completed = !block.completed;
    await block.save();
    res.json({ success: true, data: block });
  } catch (err) { next(err); }
});

module.exports = router;
