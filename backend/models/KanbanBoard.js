const mongoose = require("mongoose");

// ─── Task Card Sub-Schema ────────────────────────────────────
const taskCardSchema = new mongoose.Schema(
  {
    title:       { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    priority:    { type: String, enum: ["low", "medium", "high"], default: "medium" },
    tags:        [{ type: String, trim: true }],
    dueDate:     { type: Date },
    completed:   { type: Boolean, default: false },
  },
  { timestamps: true }
);

// ─── Column Sub-Schema ───────────────────────────────────────
const columnSchema = new mongoose.Schema({
  id:    { type: String, required: true },   // "todo" | "in-progress" | "done"
  title: { type: String, required: true },
  tasks: [taskCardSchema],
});

// ─── Board Schema ────────────────────────────────────────────
const kanbanBoardSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    title:       { type: String, required: true, trim: true, default: "My Board" },
    description: { type: String, default: "" },
    columns: {
      type: [columnSchema],
      default: [
        { id: "todo",        title: "To Do",       tasks: [] },
        { id: "in-progress", title: "In Progress",  tasks: [] },
        { id: "done",        title: "Done",         tasks: [] },
      ],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("KanbanBoard", kanbanBoardSchema);
