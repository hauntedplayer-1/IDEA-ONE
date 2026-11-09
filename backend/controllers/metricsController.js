const Metrics        = require("../models/Metrics");
const KanbanBoard    = require("../models/KanbanBoard");
const EisenhowerTask = require("../models/EisenhowerTask");
const DiaryEntry     = require("../models/DiaryEntry");
const mongoose       = require("mongoose");

function isDbReady() {
  return mongoose.connection.readyState === 1;
}

// ─── Helper: midnight UTC for a date string or today ─────────
function toMidnightUTC(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

// ─── Helper: compute streak (consecutive days with activity) ─
async function computeStreak(userId, upToDate) {
  const docs = await Metrics.find({ userId, date: { $lte: upToDate } })
    .sort({ date: -1 })
    .limit(365)
    .select("date focusMinutes totalCompleted kanbanCompleted eisenhowerCompleted")
    .lean();

  let streak = 0;
  let cursor = new Date(upToDate);
  cursor.setUTCHours(0, 0, 0, 0);

  for (const doc of docs) {
    const docDate = new Date(doc.date);
    docDate.setUTCHours(0, 0, 0, 0);
    const diff = (cursor - docDate) / (1000 * 60 * 60 * 24);
    if (diff > 1) break;          // gap in days — streak ends
    const active = doc.focusMinutes > 0 || doc.kanbanCompleted > 0 || doc.eisenhowerCompleted > 0;
    if (active) { streak++; cursor = docDate; }
    else break;
  }
  return streak;
}

// ─── Helper: live cross-collection counts ────────────────────
async function fetchLiveCounts(userId) {
  const [kanbanBoards, eisenhowerCompleted, diaryEntries] = await Promise.all([
    KanbanBoard.find({ userId }).select("columns").lean(),
    EisenhowerTask.countDocuments({ userId, completed: true }),
    DiaryEntry.find({ userId }).select("wordCount").lean(),
  ]);

  // Count all completed task cards across every board's columns
  let kanbanCompleted = 0;
  let kanbanCreated   = 0;
  for (const board of kanbanBoards) {
    for (const col of board.columns) {
      kanbanCreated   += col.tasks.length;
      kanbanCompleted += col.tasks.filter(t => t.completed).length;
      // Also count done-column tasks as completed
      if (col.id === "done") {
        // done-column tasks that aren't explicitly marked completed
        kanbanCompleted += col.tasks.filter(t => !t.completed).length;
      }
    }
  }

  const diaryWords = diaryEntries.reduce((acc, e) => acc + (e.wordCount || 0), 0);

  return { kanbanCompleted, kanbanCreated, eisenhowerCompleted, diaryWords };
}

// ════════════════════════════════════════════════════════════════
// CONTROLLERS
// ════════════════════════════════════════════════════════════════

// ─── GET /api/metrics/today ───────────────────────────────────
const getToday = async (req, res, next) => {
  try {
    if (!isDbReady()) {
      return res.json({ success: true, data: null, offline: true });
    }

    const today = toMidnightUTC();
    let doc = await Metrics.findOne({ userId: req.user.uid, date: today });

    if (!doc) {
      const live = await fetchLiveCounts(req.user.uid);
      doc = await Metrics.create({
        userId: req.user.uid,
        date: today,
        kanbanCompleted:     live.kanbanCompleted,
        eisenhowerCompleted: live.eisenhowerCompleted,
        tasksCreated:        live.kanbanCreated,
        diaryWordCount:      live.diaryWords,
      });
    }

    res.json({ success: true, data: doc });
  } catch (err) { next(err); }
};

// ─── GET /api/metrics/live ────────────────────────────────────
// Real-time computed stats (queries across collections)
const getLive = async (req, res, next) => {
  try {
    const today = toMidnightUTC();

    if (!isDbReady()) {
      return res.json({
        success: true,
        offline: true,
        data: {
          date: today,
          focusMinutes: 0,
          sessionsCount: 0,
          kanbanCompleted: 0,
          eisenhowerCompleted: 0,
          totalCompleted: 0,
          tasksCreated: 0,
          diaryWordCount: 0,
          streakDays: 0,
        },
      });
    }

    const live     = await fetchLiveCounts(req.user.uid);
    const todayDoc = await Metrics.findOne({ userId: req.user.uid, date: today }).lean();

    res.json({
      success: true,
      data: {
        date:                today,
        focusMinutes:        todayDoc?.focusMinutes        ?? 0,
        sessionsCount:       todayDoc?.sessionsCount       ?? 0,
        kanbanCompleted:     live.kanbanCompleted,
        eisenhowerCompleted: live.eisenhowerCompleted,
        totalCompleted:      live.kanbanCompleted + live.eisenhowerCompleted,
        tasksCreated:        live.kanbanCreated,
        diaryWordCount:      live.diaryWords,
        streakDays:          todayDoc?.streakDays          ?? 0,
      },
    });
  } catch (err) { next(err); }
};

// ─── GET /api/metrics/history?days=7 ─────────────────────────
const getHistory = async (req, res, next) => {
  try {
    const days  = Math.min(90, Math.max(1, parseInt(req.query.days) || 7));
    const since = toMidnightUTC();
    since.setDate(since.getDate() - days + 1);

    const docs = await Metrics.find({ userId: req.user.uid, date: { $gte: since } })
      .sort({ date: 1 })
      .lean();

    // Fill gaps with zero-docs so the chart always has `days` data points
    const filled = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(since);
      d.setDate(d.getDate() + i);
      const found = docs.find(doc => new Date(doc.date).toDateString() === d.toDateString());
      filled.push(found || { date: d, focusMinutes: 0, kanbanCompleted: 0, eisenhowerCompleted: 0 });
    }

    res.json({ success: true, data: filled });
  } catch (err) { next(err); }
};

// ─── POST /api/metrics/sync ───────────────────────────────────
/**
 * Upserts today's metrics document with the payload from the frontend.
 * The frontend calls this when:
 *   - A Pomodoro session completes (focusMinutes, sessionsCount)
 *   - The Dashboard tab is opened (triggers a fresh live-count merge)
 *
 * Body: {
 *   focusMinutes?:        number  (incremental — added to existing)
 *   sessionsCount?:       number  (incremental)
 *   date?:                string  (YYYY-MM-DD, defaults to today)
 *   refreshTaskCounts?:   boolean (re-query KanbanBoard + EisenhowerTask)
 * }
 */
const sync = async (req, res, next) => {
  try {
    const {
      focusMinutes      = 0,
      sessionsCount     = 0,
      date,
      refreshTaskCounts = false,
    } = req.body;

    if (!isDbReady()) {
      return res.json({
        success: true,
        offline: true,
        data: {
          focusMinutes: Number(focusMinutes) || 0,
          sessionsCount: Number(sessionsCount) || 0,
        },
      });
    }

    const day = toMidnightUTC(date);

    const update = {
      $set: { lastSyncedAt: new Date() },
      $inc: {
        focusMinutes:  Number(focusMinutes)  || 0,
        sessionsCount: Number(sessionsCount) || 0,
      },
    };

    if (refreshTaskCounts) {
      const live = await fetchLiveCounts(req.user.uid);
      Object.assign(update.$set, {
        kanbanCompleted:     live.kanbanCompleted,
        eisenhowerCompleted: live.eisenhowerCompleted,
        tasksCreated:        live.kanbanCreated,
        diaryWordCount:      live.diaryWords,
      });
    }

    const doc = await Metrics.findOneAndUpdate(
      { userId: req.user.uid, date: day },
      update,
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    const streak = await computeStreak(req.user.uid, day);
    doc.streakDays = streak;
    await doc.save();

    res.json({ success: true, data: doc });
  } catch (err) { next(err); }
};

module.exports = { getToday, getLive, getHistory, sync };
