import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { test } from 'node:test';
import { signCloudinaryParameters } from '../services/uploadService.js';

test('Cloudinary signature uses sorted parameters and keeps the secret out of the result', () => {
  const parameters = { timestamp: 1700000000, folder: 'info-shoppee/products' };
  const expected = crypto.createHash('sha1')
    .update('folder=info-shoppee/products&timestamp=1700000000test-secret')
    .digest('hex');

  assert.equal(signCloudinaryParameters(parameters, 'test-secret'), expected);
});
