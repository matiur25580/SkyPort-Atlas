import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from './logger.js';

export async function connectDatabase(): Promise<void> {
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  logger.info('MongoDB connection established');
}
export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
