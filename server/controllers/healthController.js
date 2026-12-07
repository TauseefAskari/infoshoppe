import { sendSuccess } from '../utils/apiResponse.js';

export function health(_req, res) {
  return sendSuccess(res, 'API is healthy.', { status: 'ok' });
}
