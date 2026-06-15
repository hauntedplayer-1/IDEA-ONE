require('node:dns/promises').setServers(['1.1.1.1', '8.8.8.8']);
require("dotenv").config();
const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");
const apiRouter = require("./routes/index");
const errorHandler = require("./middleware/errorHandler");

// ─── Connect to MongoDB ──────────────────────────────────────
connectDB();

// ─── App Initialisation ──────────────────────────────────────
const app = express();

// ─── Core Middleware ─────────────────────────────────────────
app.use(cors());               // Allow cross-origin requests from the React dev server
app.use(express.json({ limit: '50mb' }));       // Parse incoming JSON bodies (PDF base64 payloads)
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// ─── Routes ──────────────────────────────────────────────────
app.use("/api", apiRouter);

// Root ping (useful for uptime monitors / quick sanity checks)
app.get("/", (req, res) => {
  res.json({ message: "Welcome to Idea-One API 🧠" });
});

// ─── Global Error Handler (must be last) ─────────────────────
app.use(errorHandler);

// ─── Start Server ─────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Idea-One server running on http://localhost:${PORT}`);
  console.log(`   Environment : ${process.env.NODE_ENV || "development"}`);
  console.log(`   Health check: http://localhost:${PORT}/api/health`);
});
