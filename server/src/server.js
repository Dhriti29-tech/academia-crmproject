require('dotenv').config();
const app = require('./app');

const syncDatabase = require('./config/sync');
const startWorker = require('./workers/aiWorker');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // Synchronize Database Models
    await syncDatabase();
    console.log('[Server] Database synced successfully');

    // Instantiate and start background worker
    startWorker();
    console.log('[Server] AI Worker started');

    const server = app.listen(PORT, () => {
      console.log(`[Server] Server running on port ${PORT}`);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (err, promise) => {
      console.log(`Error: ${err.message}`);
      // Close server & exit process
      server.close(() => process.exit(1));
    });
  } catch (error) {
    console.error('Failed to sync database. Server startup aborted.', error);
    process.exit(1);
  }
}

startServer();

