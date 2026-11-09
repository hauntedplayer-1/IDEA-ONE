const express = require("express");
const router = express.Router();

// ─── Engine Sub-Routers ──────────────────────────────────────
const studyRoutes   = require("./study");     // ✅ Study Environment — active
const metricsRoutes = require("./metrics");   // ✅ Global Productivity Metrics
const requireAuth = require("../middleware/auth");
// const campusRoutes    = require("./campus");     // ← future engine
// const unacademyRoutes = require("./unacademy");  // ← future engine

// router.use("/campus",    campusRoutes);
// router.use("/unacademy", unacademyRoutes);

// ─── Health Check ────────────────────────────────────────────
router.get("/health", (req, res) => {
  res.json({ success: true, message: "Idea-One API is alive 🚀" });
});

router.use(requireAuth);
router.use("/study",   studyRoutes);
router.use("/metrics", metricsRoutes);

module.exports = router;
