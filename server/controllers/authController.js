import { sendSuccess } from '../utils/apiResponse.js';
import * as authService from '../services/authService.js';

export async function register(req, res) {
  const data = await authService.registerCustomer(req.validated.body);
  return sendSuccess(res, 'Account created.', data, { status: 201 });
}

export async function login(req, res) {
  const data = await authService.authenticateUser(req.validated.body);
  return sendSuccess(res, 'Signed in.', data);
}

export function logout(_req, res) {
  return sendSuccess(res, 'Signed out.', null);
}

export function me(req, res) {
  return sendSuccess(res, 'Current user.', authService.getSafeUser(req.user));
}

export async function updateMe(req, res) {
  return sendSuccess(res, 'Profile updated.', await authService.updateProfile(req.user._id, req.validated.body));
}

export async function addAddress(req, res) {
  return sendSuccess(res, 'Address added.', await authService.addAddress(req.user._id, req.validated.body), { status: 201 });
}

export async function updateAddress(req, res) {
  return sendSuccess(res, 'Address updated.', await authService.updateAddress(req.user._id, req.params.addressId, req.validated.body));
}

export async function removeAddress(req, res) {
  return sendSuccess(res, 'Address removed.', await authService.removeAddress(req.user._id, req.params.addressId));
}
