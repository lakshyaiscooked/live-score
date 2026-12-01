const mongoose = require("mongoose");

const cache = globalThis.__liveScoreMongoCache || (globalThis.__liveScoreMongoCache = { promise: null });

async function connectToDatabase() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("Missing MONGO_URI in environment");

  if (mongoose.connection.readyState === 1) return mongoose;
  if (mongoose.connection.readyState !== 2) cache.promise = null;

  if (!cache.promise) {
    cache.promise = mongoose.connect(uri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 10000,
    }).catch((error) => {
      cache.promise = null;
      throw error;
    });
  }

  return cache.promise;
}

module.exports = { connectToDatabase };
