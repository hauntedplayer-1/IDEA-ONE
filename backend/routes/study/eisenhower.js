const express         = require("express");
const router          = express.Router();
const EisenhowerTask  = require("../../models/EisenhowerTask");

// ─── GET all tasks (optionally filter by quadrant) ────────────
// GET /api/study/eisenhower?quadrant=q1
router.get("/", async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.quadrant) filter.quadrant = req.query.quadrant;
    if (req.query.completed !== undefined) filter.completed = req.query.completed === "true";

    const tasks = await EisenhowerTask.find({ ...filter, userId: req.user.uid }).sort({ createdAt: -1 });
    res.json({ success: true, data: tasks });
  } catch (err) { next(err); }
});

// ─── GET single task ──────────────────────────────────────────
// GET /api/study/eisenhower/:id
router.get("/:id", async (req, res, next) => {
  try {
    const task = await EisenhowerTask.findOne({ _id: req.params.id, userId: req.user.uid });
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    res.json({ success: true, data: task });
  } catch (err) { next(err); }
});

// ─── CREATE task ──────────────────────────────────────────────
// POST /api/study/eisenhower
router.post("/", async (req, res, next) => {
  try {
    const { title, description, quadrant, dueDate, priority, completed } = req.body;

    if (!title?.trim()) {
      return res.status(400).json({ success: false, message: "title is required" });
    }
    if (!["q1", "q2", "q3", "q4"].includes(quadrant)) {
      return res.status(400).json({ success: false, message: "quadrant must be q1, q2, q3, or q4" });
    }

    const task = await EisenhowerTask.create({
      title: title.trim(),
      description: description?.trim() || "",
      quadrant,
      ...(dueDate ? { dueDate } : {}),
      ...(priority ? { priority } : {}),
      ...(completed !== undefined ? { completed: Boolean(completed) } : {}),
      userId: req.user.uid,
    });
    res.status(201).json({ success: true, data: task });
  } catch (err) { next(err); }
});

// ─── UPDATE task (title, quadrant, dueDate, etc.) ─────────────
// PATCH /api/study/eisenhower/:id
router.patch("/:id", async (req, res, next) => {
  try {
    const allowed = ["title", "description", "quadrant", "dueDate", "priority", "completed"];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = key === "title" || key === "description"
          ? String(req.body[key]).trim()
          : req.body[key];
      }
    }
    if (updates.title === "") {
      return res.status(400).json({ success: false, message: "title cannot be empty" });
    }

    const task = await EisenhowerTask.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.uid },
      updates,
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    res.json({ success: true, data: task });
  } catch (err) { next(err); }
});

// ─── TOGGLE completion ────────────────────────────────────────
// PATCH /api/study/eisenhower/:id/toggle
router.patch("/:id/toggle", async (req, res, next) => {
  try {
    const task = await EisenhowerTask.findOne({ _id: req.params.id, userId: req.user.uid });
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    task.completed = !task.completed;
    await task.save();
    res.json({ success: true, data: task });
  } catch (err) { next(err); }
});

// ─── DELETE task ──────────────────────────────────────────────
// DELETE /api/study/eisenhower/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const task = await EisenhowerTask.findOneAndDelete({ _id: req.params.id, userId: req.user.uid });
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    res.json({ success: true, message: "Task deleted" });
  } catch (err) { next(err); }
});

module.exports = router;
