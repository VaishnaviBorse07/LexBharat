const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI not set in environment');
    process.exit(1);
  }

  const options = {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  };

  let attempts = 0;
  const maxAttempts = 5;

  while (attempts < maxAttempts) {
    try {
      const conn = await mongoose.connect(uri, options);
      console.log(`MongoDB connected: ${conn.connection.host} (${conn.connection.name})`);
      return conn;
    } catch (err) {
      attempts++;
      console.error(`MongoDB connection attempt ${attempts}/${maxAttempts} failed: ${err.message}`);
      if (attempts >= maxAttempts) {
        console.error('Max connection attempts reached. Exiting.');
        process.exit(1);
      }
      await new Promise(r => setTimeout(r, 2000 * attempts));
    }
  }
};

// Graceful disconnect on app termination
process.on('SIGINT', async () => {
  await mongoose.connection.close();
  console.log('MongoDB disconnected on app termination');
  process.exit(0);
});

module.exports = connectDB;
