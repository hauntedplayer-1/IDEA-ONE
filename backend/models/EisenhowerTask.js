const mongoose = require("mongoose");

/**
 * EisenhowerTask — a task placed in one of the four quadrants of the
 * Eisenhower Decision Matrix:
 *
 *   Q1 — Urgent   + Important   → Do First
 *   Q2 — Not Urgent + Important → Schedule
 *   Q3 — Urgent   + Not Important → Delegate
 *   Q4 — Not Urgent + Not Important → Eliminate
 *
 * The quadrant field encodes both dimensions so the UI can render the
 * 2×2 grid without extra computation.
 */
const eisenhowerTaskSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    quadrant: {
      type: String,
      required: true,
      enum: ["q1", "q2", "q3", "q4"],
      // q1=Urgent+Important  q2=!Urgent+Important
      // q3=Urgent+!Important q4=!Urgent+!Important
    },
    completed: {
      type: Boolean,
      default: false,
    },
    dueDate: {
      type: Date,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
  },
  { timestamps: true }
);

eisenhowerTaskSchema.index({ quadrant: 1, completed: 1 });

module.exports = mongoose.model("EisenhowerTask", eisenhowerTaskSchema);
