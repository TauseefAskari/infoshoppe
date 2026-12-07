import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { HttpError } from '../utils/HttpError.js';

function createToken(user) {
  if (!env.JWT_SECRET) throw new HttpError(500, 'JWT configuration is incomplete.');
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
}

export async function registerCustomer({ name, email, password }) {
  if (await User.findOne({ email })) throw new HttpError(409, 'An account already exists for this email.');
  try {
    const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12), role: 'customer' });
    return { token: createToken(user), user: user.toSafeObject() };
  } catch (error) {
    if (error.code === 11000) throw new HttpError(409, 'An account already exists for this email.');
    throw error;
  }
}

export async function authenticateUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await user.comparePassword(password)) || !user.isActive) {
    throw new HttpError(401, 'Invalid email or password.');
  }
  return { token: createToken(user), user: user.toSafeObject() };
}

export function getSafeUser(user) {
  return user.toSafeObject();
}

export async function updateProfile(userId, input) {
  const user = await User.findById(userId);
  if (!user) throw new HttpError(404, 'User not found.');
  if (input.name !== undefined) user.name = input.name;
  if (input.phone !== undefined) user.phone = input.phone;
  await user.save();
  return user.toSafeObject();
}

export async function addAddress(userId, input) {
  const user = await User.findById(userId);
  if (!user) throw new HttpError(404, 'User not found.');
  if (input.isDefault) user.addresses.forEach((address) => { address.isDefault = false; });
  if (user.addresses.length === 0) input.isDefault = true;
  user.addresses.push(input);
  await user.save();
  return user.toSafeObject();
}

export async function updateAddress(userId, addressId, input) {
  const user = await User.findById(userId);
  if (!user) throw new HttpError(404, 'User not found.');
  const address = user.addresses.id(addressId);
  if (!address) throw new HttpError(404, 'Address not found.');
  if (input.isDefault) user.addresses.forEach((entry) => { entry.isDefault = false; });
  Object.assign(address, input);
  await user.save();
  return user.toSafeObject();
}

export async function removeAddress(userId, addressId) {
  const user = await User.findById(userId);
  if (!user) throw new HttpError(404, 'User not found.');
  const address = user.addresses.id(addressId);
  if (!address) throw new HttpError(404, 'Address not found.');
  const wasDefault = address.isDefault;
  address.deleteOne();
  if (wasDefault && user.addresses.length > 0) user.addresses[0].isDefault = true;
  await user.save();
  return user.toSafeObject();
}
