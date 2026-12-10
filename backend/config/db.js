const mongoose = require('mongoose');

/**
 * Connects the Express application to MongoDB via Mongoose.
 */
const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI environment variable is not defined');
  }

  const conn = await mongoose.connect(uri);
  console.log(`MongoDB Connected: ${conn.connection.host} (DB: ${conn.connection.name})`);
  return conn;
};

module.exports = connectDB;
