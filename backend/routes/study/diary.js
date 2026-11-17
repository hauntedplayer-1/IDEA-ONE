const express    = require("express");
const router     = express.Router();
const DiaryEntry = require("../../models/DiaryEntry");

// ─── GET all entries (newest first, paginated) ────────────────
// GET /api/study/diary?page=1&limit=10
router.get("/", async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 20);
    const skip  = (page - 1) * limit;

    const [entries, total] = await Promise.all([
      DiaryEntry.find({ userId: req.user.uid }).sort({ date: -1 }).skip(skip).limit(limit),
      DiaryEntry.countDocuments({ userId: req.user.uid }),
    ]);

    res.json({
      success: true,
      data:    entries,
      meta:    { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) { next(err); }
});

// ─── GET entry by date ────────────────────────────────────────
// GET /api/study/diary/date/:dateString   (YYYY-MM-DD)
router.get("/date/:dateString", async (req, res, next) => {
  try {
    const day  = new Date(req.params.dateString);
    const next = new Date(day); next.setDate(next.getDate() + 1);
    const entry = await DiaryEntry.findOne({ userId: req.user.uid, date: { $gte: day, $lt: next } });
    res.json({ success: true, data: entry || null });
  } catch (err) { next(err); }
});

// ─── GET single entry by ID ───────────────────────────────────
// GET /api/study/diary/:id
router.get("/:id", async (req, res, next) => {
  try {
    const entry = await DiaryEntry.findOne({ _id: req.params.id, userId: req.user.uid });
    if (!entry) return res.status(404).json({ success: false, message: "Entry not found" });
    res.json({ success: true, data: entry });
  } catch (err) { next(err); }
});

// ─── CREATE entry ─────────────────────────────────────────────
// POST /api/study/diary
router.post("/", async (req, res, next) => {
  try {
    const entry = await DiaryEntry.create({ ...req.body, userId: req.user.uid });
    res.status(201).json({ success: true, data: entry });
  } catch (err) { next(err); }
});

// ─── UPDATE entry (upsert by date is also supported) ─────────
// PATCH /api/study/diary/:id
router.patch("/:id", async (req, res, next) => {
  try {
    const { date, title, content, mood, tags, wordCount } = req.body;
    const entry = await DiaryEntry.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.uid },
      { date, title, content, mood, tags, wordCount },
      { new: true, runValidators: true }
    );
    if (!entry) return res.status(404).json({ success: false, message: "Entry not found" });
    res.json({ success: true, data: entry });
  } catch (err) { next(err); }
});

// ─── UPSERT by date (save today's entry) ─────────────────────
// PUT /api/study/diary/date/:dateString
router.put("/date/:dateString", async (req, res, next) => {
  try {
    const day = new Date(req.params.dateString);
    day.setUTCHours(0, 0, 0, 0);

    const { title, content, mood, tags } = req.body;
    const payload = {
      date: day,
      title: title?.trim() || "",
      content: content ?? "",
      mood: mood || "😊",
      tags: Array.isArray(tags)
        ? tags.map((tag) => String(tag).trim()).filter(Boolean)
        : [],
    };

    const entry = await DiaryEntry.findOneAndUpdate(
      { userId: req.user.uid, date: day },
      payload,
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.json({ success: true, data: entry });
  } catch (err) { next(err); }
});

// ─── DELETE entry ─────────────────────────────────────────────
// DELETE /api/study/diary/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const entry = await DiaryEntry.findOneAndDelete({ _id: req.params.id, userId: req.user.uid });
    if (!entry) return res.status(404).json({ success: false, message: "Entry not found" });
    res.json({ success: true, message: "Entry deleted" });
  } catch (err) { next(err); }
});

module.exports = router;
