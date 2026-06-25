const { Queue } = require('bullmq');
const IORedis = require('ioredis');
require('dotenv').config();

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

// Lazy connection to prevent crashes if Redis is offline locally
const connection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null,
  lazyConnect: true
});

connection.on('error', (err) => {
  console.warn('ai-scoring Queue Redis connection offline:', err.message);
});

const aiQueue = new Queue('ai-scoring', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
  },
});

module.exports = aiQueue;
