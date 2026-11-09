const mongoose = require("mongoose");

/**
 * Metrics — one document per calendar day.
 *
 * Stores cross-tool aggregated productivity data so dashboards
 * can show historical trends without re-querying every collection.
 *
 * focusMinutes      — accumulated Pomodoro / focus timer minutes
 * sessionsCount     — number of completed focus sessions today
 * kanbanCompleted   — snapshot of done-column task count at last sync
 * eisenhowerCompleted — snapshot of completed Eisenhower tasks at last sync
 * diaryWordCount    — total words written across all diary entries today
 * tasksCreated      — total new tasks created (Kanban + Eisenhower)
 * streakDays        — computed consecutive active-day streak at sync time
 */
const metricsSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    date: {
      type: Date,
      required: true,
    },

    // ─ Focus Timer ─────────────────────────────────────────────
    focusMinutes: { type: Number, default: 0, min: 0 },
    sessionsCount: { type: Number, default: 0, min: 0 },

    // ─ Task Completion Snapshots ────────────────────────────────
    kanbanCompleted:      { type: Number, default: 0, min: 0 },
    eisenhowerCompleted:  { type: Number, default: 0, min: 0 },
    tasksCreated:         { type: Number, default: 0, min: 0 },

    // ─ Diary ───────────────────────────────────────────────────
    diaryWordCount: { type: Number, default: 0, min: 0 },

    // ─ Derived / Meta ──────────────────────────────────────────
    streakDays:   { type: Number, default: 0, min: 0 },
    lastSyncedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Fast queries for a date range (history charts)
metricsSchema.index({ userId: 1, date: 1 }, { unique: true });
metricsSchema.index({ date: -1 });

// ─── Virtual: total completed tasks ──────────────────────────
metricsSchema.virtual("totalCompleted").get(function () {
  return this.kanbanCompleted + this.eisenhowerCompleted;
});

metricsSchema.set("toJSON", { virtuals: true });

module.exports = mongoose.model("Metrics", metricsSchema);
