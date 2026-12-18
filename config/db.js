const mongoose = require("mongoose");

/**
 * Connect to MongoDB using the MONGO_URI environment variable.
 * Throws an error if the connection fails so the server does not start without a database.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error("MONGO_URI is not defined in environment variables");
  }

  const conn = await mongoose.connect(mongoUri);
  console.log(
    `MongoDB Connected: ${conn.connection.host} (Database: ${conn.connection.name})`
  );

  return conn;
};

module.exports = connectDB;
