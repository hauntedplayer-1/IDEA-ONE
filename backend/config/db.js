const mongoose = require("mongoose");

/**
 * connectDB — Establishes a Mongoose connection to MongoDB Atlas.
 * In production, exits on failure. In development, logs a warning and
 * lets the API boot so routes can be exercised without a live cluster.
 */
const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    console.warn("⚠️  MONGO_URI is not set — running without a database");
    return;
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);

    if (process.env.NODE_ENV === "production") {
      process.exit(1);
    }

    console.warn("⚠️  Continuing without database in development mode");
  }
};

module.exports = connectDB;
