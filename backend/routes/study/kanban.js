const express = require("express");
const router  = express.Router();
const KanbanBoard = require("../../models/KanbanBoard");

// ─── GET all boards ──────────────────────────────────────────
// GET /api/study/kanban
router.get("/", async (req, res, next) => {
  try {
    const boards = await KanbanBoard.find().sort({ updatedAt: -1 });
    res.json({ success: true, data: boards });
  } catch (err) { next(err); }
});

// ─── GET single board ────────────────────────────────────────
// GET /api/study/kanban/:boardId
router.get("/:boardId", async (req, res, next) => {
  try {
    const board = await KanbanBoard.findById(req.params.boardId);
    if (!board) return res.status(404).json({ success: false, message: "Board not found" });
    res.json({ success: true, data: board });
  } catch (err) { next(err); }
});

// ─── CREATE board ────────────────────────────────────────────
// POST /api/study/kanban
router.post("/", async (req, res, next) => {
  try {
    const board = await KanbanBoard.create(req.body);
    res.status(201).json({ success: true, data: board });
  } catch (err) { next(err); }
});

// ─── UPDATE board (title / description) ──────────────────────
// PATCH /api/study/kanban/:boardId
router.patch("/:boardId", async (req, res, next) => {
  try {
    const board = await KanbanBoard.findByIdAndUpdate(
      req.params.boardId,
      req.body,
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
    const board = await KanbanBoard.findByIdAndDelete(req.params.boardId);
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
    const { columnId, ...taskData } = req.body;
    const board = await KanbanBoard.findById(req.params.boardId);
    if (!board) return res.status(404).json({ success: false, message: "Board not found" });

    const column = board.columns.find(c => c.id === columnId);
    if (!column) return res.status(404).json({ success: false, message: "Column not found" });

    column.tasks.push(taskData);
    await board.save();
    res.status(201).json({ success: true, data: board });
  } catch (err) { next(err); }
});

// ─── UPDATE task (e.g. move to new column) ────────────────────
// PATCH /api/study/kanban/:boardId/tasks/:taskId
router.patch("/:boardId/tasks/:taskId", async (req, res, next) => {
  try {
    const { newColumnId, ...updates } = req.body;
    const board = await KanbanBoard.findById(req.params.boardId);
    if (!board) return res.status(404).json({ success: false, message: "Board not found" });

    // Find and remove task from its current column
    let task;
    for (const col of board.columns) {
      const idx = col.tasks.findIndex(t => t._id.toString() === req.params.taskId);
      if (idx !== -1) {
        task = col.tasks.splice(idx, 1)[0];
        break;
      }
    }
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });

    // Apply field updates
    Object.assign(task, updates);

    // Place in new column if requested, otherwise back in the same column
    const targetColId = newColumnId || task.columnId;
    const targetCol = board.columns.find(c => c.id === (newColumnId || "todo"));
    // If no column matched, put back in first column
    (targetCol || board.columns[0]).tasks.push(task);

    board.markModified("columns");
    await board.save();
    res.json({ success: true, data: board });
  } catch (err) { next(err); }
});

// ─── DELETE task ──────────────────────────────────────────────
// DELETE /api/study/kanban/:boardId/tasks/:taskId
router.delete("/:boardId/tasks/:taskId", async (req, res, next) => {
  try {
    const board = await KanbanBoard.findById(req.params.boardId);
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
