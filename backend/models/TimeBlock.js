const mongoose = require("mongoose");

/**
 * TimeBlock — a single entry on a time-blocked daily timeline.
 *
 * Fields:
 *  date      — calendar day this block belongs to (stored as midnight UTC)
 *  startTime — "HH:MM" 24-hour string (e.g. "09:00")
 *  endTime   — "HH:MM" 24-hour string (e.g. "10:30")
 *  title     — short label shown in the timeline
 *  description — optional notes / agenda for the block
 *  color     — hex colour for visual differentiation in the UI
 *  completed — toggled when the user finishes the block
 *  category  — freeform label (e.g. "Study", "Break", "Exercise")
 */
const timeBlockSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    date: {
      type: Date,
      required: true,
    },
    startTime: {
      type: String,
      required: true,
      match: [/^\d{2}:\d{2}$/, "startTime must be in HH:MM format"],
    },
    endTime: {
      type: String,
      required: true,
      match: [/^\d{2}:\d{2}$/, "endTime must be in HH:MM format"],
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
    },
    color: {
      type: String,
      default: "#ff66aa",   // matches --vibe-accent (Arcade Rhythm)
    },
    completed: {
      type: Boolean,
      default: false,
    },
    category: {
      type: String,
      enum: ["study", "break", "exercise", "meal", "social", "other"],
      default: "study",
    },
  },
  { timestamps: true }
);

// Index for fast queries by date range
timeBlockSchema.index({ date: 1, startTime: 1 });

module.exports = mongoose.model("TimeBlock", timeBlockSchema);
