const mongoose = require('mongoose');
const { env } = require('./env');

/**
 * Establishes a connection to MongoDB using Mongoose.
 * Exits the process with failure if the initial connection fails.
 */
async function connectDB() {
  try {
    const connection = await mongoose.connect(env.mongodbUri);
    console.log(
      `MongoDB connected: ${connection.connection.host}/${connection.connection.name}`
    );
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
}

/**
 * Closes the active Mongoose connection cleanly during graceful shutdown.
 */
async function disconnectDB() {
  await mongoose.connection.close();
  console.log('MongoDB connection closed.');
}

module.exports = { connectDB, disconnectDB };
