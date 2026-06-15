const mongoose = require("mongoose");

/**
 * connectDB — Establishes a Mongoose connection to MongoDB Atlas.
 * Called once at server startup. Exits the process on failure so
 * a crash-restart manager (e.g. PM2 / nodemon) can retry cleanly.
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
