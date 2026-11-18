const express = require("express");
const router  = express.Router();
const KanbanBoard = require("../../models/KanbanBoard");

// ─── GET all boards ──────────────────────────────────────────
// GET /api/study/kanban
router.get("/", async (req, res, next) => {
  try {
    const boards = await KanbanBoard.find({ userId: req.user.uid }).sort({ updatedAt: -1 });
    res.json({ success: true, data: boards });
  } catch (err) { next(err); }
});

// ─── GET single board ────────────────────────────────────────
// GET /api/study/kanban/:boardId
router.get("/:boardId", async (req, res, next) => {
  try {
    const board = await KanbanBoard.findOne({ _id: req.params.boardId, userId: req.user.uid });
    if (!board) return res.status(404).json({ success: false, message: "Board not found" });
    res.json({ success: true, data: board });
  } catch (err) { next(err); }
});

// ─── CREATE board ────────────────────────────────────────────
// POST /api/study/kanban
router.post("/", async (req, res, next) => {
  try {
    const board = await KanbanBoard.create({ ...req.body, userId: req.user.uid });
    res.status(201).json({ success: true, data: board });
  } catch (err) { next(err); }
});

// ─── UPDATE board (title / description) ──────────────────────
// PATCH /api/study/kanban/:boardId
router.patch("/:boardId", async (req, res, next) => {
  try {
    const { title, description, columns } = req.body;
    const board = await KanbanBoard.findOneAndUpdate(
      { _id: req.params.boardId, userId: req.user.uid },
      { title, description, columns },
      { new: true, runValidators: true }
    );
    if (!board) return res.status(404).json({ success: false, message: "Board not found" });
    res.json({ success: true, data: board });
  } catch (err) { next(err); }
});

// ─── DELETE board ─────────────────────────────────────────────
// DELETE /api/study/kanban/:boardId
router.delete("/:boardId", async (req, res, next) => {
  try {
    const board = await KanbanBoard.findOneAndDelete({ _id: req.params.boardId, userId: req.user.uid });
    if (!board) return res.status(404).json({ success: false, message: "Board not found" });
    res.json({ success: true, message: "Board deleted" });
  } catch (err) { next(err); }
});

// ═══════════════════════════════════════════════════════════════
// TASK CARD sub-routes  /api/study/kanban/:boardId/tasks
// ═══════════════════════════════════════════════════════════════

// ─── ADD task to column ───────────────────────────────────────
// POST /api/study/kanban/:boardId/tasks
router.post("/:boardId/tasks", async (req, res, next) => {
  try {
    const { columnId, title, description, priority, tags, dueDate, completed } = req.body;
    const board = await KanbanBoard.findOne({ _id: req.params.boardId, userId: req.user.uid });
    if (!board) return res.status(404).json({ success: false, message: "Board not found" });

    const column = board.columns.find(c => c.id === columnId);
    if (!column) return res.status(404).json({ success: false, message: "Column not found" });
    if (!title?.trim()) {
      return res.status(400).json({ success: false, message: "title is required" });
    }

    column.tasks.push({
      title: title.trim(),
      description: description?.trim() || "",
      priority: priority || "medium",
      ...(Array.isArray(tags) ? { tags } : {}),
      ...(dueDate ? { dueDate } : {}),
      ...(completed !== undefined ? { completed: Boolean(completed) } : {}),
    });
    board.markModified("columns");
    await board.save();
    res.status(201).json({ success: true, data: board });
  } catch (err) { next(err); }
});

// ─── UPDATE task (e.g. move to new column) ────────────────────
// PATCH /api/study/kanban/:boardId/tasks/:taskId
router.patch("/:boardId/tasks/:taskId", async (req, res, next) => {
  try {
    const { newColumnId, ...updates } = req.body;
    const board = await KanbanBoard.findOne({ _id: req.params.boardId, userId: req.user.uid });
    if (!board) return res.status(404).json({ success: false, message: "Board not found" });

    if (newColumnId !== undefined && !board.columns.some(column=>column.id===newColumnId)) return res.status(400).json({success:false,message:'Choose an existing destination column.'});

    // Find and remove task from its current column
    let task;
    let sourceColumnId;
    for (const col of board.columns) {
      const idx = col.tasks.findIndex(t => t._id.toString() === req.params.taskId);
      if (idx !== -1) {
        task = col.tasks.splice(idx, 1)[0];
        sourceColumnId = col.id;
        break;
      }
    }
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });

    // Apply whitelisted field updates only
    const allowed = ["title", "description", "priority", "tags", "dueDate", "completed"];
    for (const key of allowed) {
      if (updates[key] !== undefined) {
        task[key] = key === "title" || key === "description"
          ? String(updates[key]).trim()
          : updates[key];
      }
    }
    if (task.title === "") {
      return res.status(400).json({ success: false, message: "title cannot be empty" });
    }

    if (newColumnId === "done") task.completed = true;
    if (newColumnId && newColumnId !== "done") task.completed = false;

    const targetCol = board.columns.find(c => c.id === (newColumnId || sourceColumnId));
    targetCol.tasks.push(task);

    board.markModified("columns");
    await board.save();
    res.json({ success: true, data: board });
  } catch (err) { next(err); }
});

// ─── DELETE task ──────────────────────────────────────────────
// DELETE /api/study/kanban/:boardId/tasks/:taskId
router.delete("/:boardId/tasks/:taskId", async (req, res, next) => {
  try {
    const board = await KanbanBoard.findOne({ _id: req.params.boardId, userId: req.user.uid });
    if (!board) return res.status(404).json({ success: false, message: "Board not found" });

    let removed = false;
    for (const col of board.columns) {
      const idx = col.tasks.findIndex(t => t._id.toString() === req.params.taskId);
      if (idx !== -1) { col.tasks.splice(idx, 1); removed = true; break; }
    }
    if (!removed) return res.status(404).json({ success: false, message: "Task not found" });

    board.markModified("columns");
    await board.save();
    res.json({ success: true, data: board });
  } catch (err) { next(err); }
});

module.exports = router;
