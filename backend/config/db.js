const mongoose = require("mongoose");

/**
 * connectDB — Establishes a Mongoose connection to MongoDB Atlas.
 * Production startup fails when the database cannot be reached so Render
 * does not report a healthy service that cannot serve its API.
 */
const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    const message = "MONGO_URI is not set";
    if (process.env.NODE_ENV === "production") {
      throw new Error(message);
    }
    console.warn(`⚠️  ${message} — running without a database`);
    return false;
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);

    if (process.env.NODE_ENV === "production") {
      throw error;
    }

    console.warn("⚠️  Continuing without database in development mode");
    return false;
  }
};

module.exports = connectDB;
