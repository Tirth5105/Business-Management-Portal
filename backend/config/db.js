// This file's only job is to connect to MongoDB using the connection string
// stored in our .env file. We keep it separate so server.js stays clean.

const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // mongoose.connect() reads the connection string and opens a connection
    // to our Atlas cluster. Since it returns a Promise, we use await.
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error.message}`);
    // If we can't connect to the DB, there's no point running the server.
    process.exit(1);
  }
};

module.exports = connectDB;
