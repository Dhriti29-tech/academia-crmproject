const connectDB = require('./database');

// MongoDB via Mongoose creates collections automatically on first write.
// This wrapper keeps server.js import unchanged.
async function syncDatabase() {
  await connectDB();
}

module.exports = syncDatabase;
