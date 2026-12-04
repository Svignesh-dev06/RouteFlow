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
let connectionPromise;

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is not configured.');
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGO_URI)
      .then(() => {
        console.log('MongoDB connected successfully.');
        return mongoose.connection;
      })
      .catch((error) => {
        connectionPromise = null;
        throw error;
      });
  }

  return connectionPromise;
};

module.exports = connectDB;
