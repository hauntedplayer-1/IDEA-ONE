const mongoose = require("mongoose");
const DiaryEntry = require("../models/DiaryEntry");
const Metrics = require("../models/Metrics");

async function updateDailyIndexes(model) {
  // Install the per-account uniqueness constraint before removing the old global one.
  await model.createIndexes();
  const indexes = await model.collection.indexes();
  const legacy = indexes.find(({ key, unique }) =>
    unique && key.date === 1 && Object.keys(key).length === 1);
  if (legacy) {
    try {
      await model.collection.dropIndex(legacy.name);
    } catch (error) {
      if (error.code !== 27) throw error; // Another instance already dropped it.
    }
  }
}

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
    await Promise.all([updateDailyIndexes(DiaryEntry), updateDailyIndexes(Metrics)]);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    await mongoose.disconnect();
    console.error(`❌ MongoDB Connection Error: ${error.message}`);

    if (process.env.NODE_ENV === "production") {
      throw error;
    }

    console.warn("⚠️  Continuing without database in development mode");
    return false;
  }
};

module.exports = connectDB;
