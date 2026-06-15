const express = require("express");
const router = express.Router();

// ─── Engine Sub-Routers ──────────────────────────────────────
// Mount each engine's router under its own namespace.
// Campus Web and Unacademy routers will be plugged in here
// when those engines are built — no changes to server.js needed.

// const studyRoutes     = require("./study");      // ← uncomment when ready
// const campusRoutes    = require("./campus");     // ← future engine
// const unacademyRoutes = require("./unacademy");  // ← future engine

// router.use("/study",     studyRoutes);
// router.use("/campus",    campusRoutes);
// router.use("/unacademy", unacademyRoutes);

// ─── Health Check ────────────────────────────────────────────
router.get("/health", (req, res) => {
  res.json({ success: true, message: "Idea-One API is alive 🚀" });
});

module.exports = router;
