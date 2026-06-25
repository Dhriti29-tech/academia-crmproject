const mongoose = require('mongoose');
require('dotenv').config();

const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  console.error('[DB] MONGODB_URI is not defined in environment variables.');
  process.exit(1);
}

async function connectDB() {
  try {
    await mongoose.connect(mongoUri);
    console.log('[DB] MongoDB connected successfully');
  } catch (error) {
    console.error('[DB] MongoDB connection failed:', error.message);
    throw error;
  }
}

module.exports = connectDB;
