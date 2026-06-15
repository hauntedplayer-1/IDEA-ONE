const express = require("express");
const router  = express.Router();

// ─── Study Engine Sub-Routers ────────────────────────────────
const kanbanRoutes      = require("./kanban");
const timeblocksRoutes  = require("./timeblocks");
const eisenhowerRoutes  = require("./eisenhower");
const diaryRoutes       = require("./diary");

router.use("/kanban",      kanbanRoutes);
router.use("/timeblocks",  timeblocksRoutes);
router.use("/eisenhower",  eisenhowerRoutes);
router.use("/diary",       diaryRoutes);

// ─── Study Engine Health ─────────────────────────────────────
router.get("/", (req, res) => {
  res.json({
    success: true,
    engine:  "Study Environment",
    tools:   ["kanban", "timeblocks", "eisenhower", "diary"],
  });
});

module.exports = router;
