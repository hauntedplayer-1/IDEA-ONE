const express       = require("express");
const router        = express.Router();
const { chat, quickAction, generateArtifact } = require("../../controllers/aiController");

// ─── Rate-limit guard (simple in-memory, per-IP) ─────────────
// Prevents runaway loops from hammering the Gemini API during dev.
// Replace with express-rate-limit in production.
const requestLog = new Map();
const WINDOW_MS  = 60_000;  // 1 minute
const MAX_REQ    = 30;       // max 30 requests per minute per IP

function devRateLimit(req, res, next) {
  const ip  = req.user?.uid || req.ip || "unknown";
  const now = Date.now();
  for (const [key, value] of requestLog) if (value.resetAt < now) requestLog.delete(key);
  const log = requestLog.get(ip) || { count: 0, resetAt: now + WINDOW_MS };

  if (now > log.resetAt) { log.count = 0; log.resetAt = now + WINDOW_MS; }
  log.count++;
  requestLog.set(ip, log);

  if (log.count > MAX_REQ) {
    return res.status(429).json({
      success: false,
      message: `Too many AI requests. Limit: ${MAX_REQ} per minute.`,
    });
  }
  next();
}

// ─── Routes ──────────────────────────────────────────────────
// POST /api/study/ai/chat
// Body: { message, history?, fileData? }
router.post("/chat", devRateLimit, chat);

// POST /api/study/ai/quick
// Body: { action, context, fileData? }
router.post("/quick", devRateLimit, quickAction);
router.post("/generate", devRateLimit, generateArtifact);
router.use("/jobs", require("./generationJobs"));

// GET /api/study/ai/status
// Returns whether the API key is configured (does NOT expose the key)
router.get("/status", (req, res) => {
  const configured = Boolean(process.env.GEMINI_API_KEY?.trim());
  res.json({
    success: true,
    configured,
    model: "gemini-2.5-flash",
    dailyRequestLimit: require("../../lib/aiBudget").dailyLimit(),
    message: configured
      ? "ARIA is ready 🤖"
      : "GEMINI_API_KEY not set — add it to backend/.env",
  });
});

module.exports = router;
