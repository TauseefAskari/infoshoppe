import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { HttpError } from '../utils/HttpError.js';

export async function provisionAdmin({ email, password, userModel = User }) {
  if (typeof password !== 'string' || password.length < 8) {
    throw new HttpError(400, 'ADMIN_PASSWORD must be at least 8 characters.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await userModel.findOne({ email: normalizedEmail });
  if (existing && existing.role !== 'admin') {
    throw new HttpError(409, 'ADMIN_EMAIL belongs to a customer account. Use a separate admin email.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  if (existing) {
    existing.passwordHash = passwordHash;
    existing.isActive = true;
    await existing.save();
    return { user: existing, created: false };
  }

  const user = await userModel.create({
    name: 'Info Shoppee Admin',
    email: normalizedEmail,
    passwordHash,
    role: 'admin',
  });
  return { user, created: true };
}
