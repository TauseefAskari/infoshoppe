import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDatabase() {
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required to start the API server.');
  }

  await mongoose.connect(env.MONGODB_URI);
  console.info('Connected to MongoDB.');
}
