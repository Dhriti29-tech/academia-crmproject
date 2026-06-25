const { Worker } = require('bullmq');
const IORedis = require('ioredis');
const { Institution } = require('../models');
const { scoreLead } = require('../services/aiService');
require('dotenv').config();

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

const connection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null,
  lazyConnect: true,
});

connection.on('error', (err) => {
  console.warn('ai-scoring Worker Redis connection offline:', err.message);
});

const startWorker = () => {
  const worker = new Worker(
    'ai-scoring',
    async (job) => {
      const { leadId } = job.data;
      console.log(`[Worker] Started processing lead ID: ${leadId}`);

      const lead = await Institution.findById(leadId);
      if (!lead) {
        console.warn(`[Worker] Lead ID: ${leadId} not found in database.`);
        return;
      }

      try {
        const aiResults = await scoreLead(lead);
        lead.aiScore = aiResults.score;
        lead.priority = aiResults.priority;
        lead.nextBestAction = aiResults.nextBestAction;
        lead.outreachEmail = aiResults.outreachEmail;
        await lead.save();
        console.log(`[Worker] Successfully scored and updated lead ID: ${leadId}`);
      } catch (error) {
        console.error(`[Worker] Error scoring lead ID: ${leadId}:`, error.message);
        throw error;
      }
    },
    { connection, concurrency: 1 }
  );

  worker.on('completed', (job) => {
    console.log(`[Worker] Job ${job.id} completed successfully`);
  });

  worker.on('failed', (job, err) => {
    console.error(`[Worker] Job ${job?.id} failed with error:`, err.message);
  });

  return worker;
};

module.exports = startWorker;
