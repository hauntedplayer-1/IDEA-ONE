const express = require("express");
const router  = express.Router();

// ─── Study Engine Sub-Routers ────────────────────────────────
const kanbanRoutes     = require("./kanban");
const timeblocksRoutes = require("./timeblocks");
const eisenhowerRoutes = require("./eisenhower");
const diaryRoutes      = require("./diary");
const aiRoutes         = require("./ai");           // ✅ Active Learning AI

router.use("/kanban",     kanbanRoutes);
router.use("/timeblocks", timeblocksRoutes);
router.use("/eisenhower", eisenhowerRoutes);
router.use("/diary",      diaryRoutes);
router.use("/ai",         aiRoutes);               // POST /chat  POST /quick  GET /status

// ─── Study Engine Health ─────────────────────────────────────
router.get("/", (req, res) => {
  res.json({
    success: true,
    engine:  "Study Environment",
    tools:   ["kanban", "timeblocks", "eisenhower", "diary", "ai"],
  });
});

module.exports = router;

