import 'dotenv/config';
import mongoose from 'mongoose';
import { provisionAdmin } from '../services/adminProvisioningService.js';

const uri = process.env.MONGODB_URI;
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;

if (!uri || !email || !password) {
  throw new Error('Set MONGODB_URI, ADMIN_EMAIL and ADMIN_PASSWORD before running the admin seed.');
}
await mongoose.connect(uri);
try {
  const { user, created } = await provisionAdmin({ email, password });
  console.info(`${created ? 'Created' : 'Updated'} admin account: ${user.email}`);
} finally {
  await mongoose.disconnect();
}
