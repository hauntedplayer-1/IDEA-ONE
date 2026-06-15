const express = require("express");
const router  = express.Router();
const { getToday, getLive, getHistory, sync } = require("../controllers/metricsController");

// GET  /api/metrics/today        — today's stored metrics doc (seeds on first call)
router.get("/today",   getToday);

// GET  /api/metrics/live         — real-time counts from all collections
router.get("/live",    getLive);

// GET  /api/metrics/history?days=7  — gap-filled history for chart rendering
router.get("/history", getHistory);

// POST /api/metrics/sync         — upsert focus minutes + optional task-count refresh
router.post("/sync",   sync);

module.exports = router;
