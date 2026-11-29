// ============================================================
// Backend/config/db.js
//
// Purpose: Establishes the Mongoose connection to MongoDB Atlas.
//
// Why a separate file?
//   Keeping the DB connection in its own module means server.js
//   stays clean, and we can import this function anywhere that
//   needs to know about the connection state later.
// ============================================================

const mongoose = require('mongoose');

/**
 * connectDB
 * Connects Mongoose to the MongoDB Atlas cluster using the
 * MONGO_URI environment variable loaded by dotenv in server.js.
 *
 * - Throws (and exits the process) if the URI is missing or
 *   the connection fails, so we never start the server in a
 *   broken state.
 */
const connectDB = async () => {
  // Guard: refuse to start if the URI was not provided
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is not defined. Check Backend/.env or your environment configuration.');
    process.exit(1); // Exit the Node process — do not start the server
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log('MongoDB connected successfully.');
  } catch {
    console.error('MongoDB connection failed. Check Atlas connectivity and credentials.');
    process.exit(1); // Exit so the server never starts in a broken state
  }
};

module.exports = connectDB;
