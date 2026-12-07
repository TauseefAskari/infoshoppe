import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import express from 'express';
import { z } from 'zod';
import app from '../app.js';
import { errorHandler } from '../middleware/errorHandler.js';
import { validateRequest } from '../middleware/validateRequest.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test('health endpoint returns the API response envelope', async () => {
  const response = await fetch(`${baseUrl}/api/v1/health`);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.match(response.headers.get('x-request-id'), /^[0-9a-f-]{36}$/);
  assert.deepEqual(body, {
    success: true,
    message: 'API is healthy.',
    data: { status: 'ok' },
    meta: {},
  });
});

test('unknown routes return a not-found response envelope', async () => {
  const response = await fetch(`${baseUrl}/api/v1/missing`);
  const body = await response.json();

  assert.equal(response.status, 404);
  assert.equal(body.success, false);
  assert.equal(body.message, 'Route not found.');
  assert.deepEqual(body.errors, []);
});

test('offer slide mutations require an authenticated admin', async () => {
  const response = await fetch(`${baseUrl}/api/v1/offer-slides`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.success, false);
});

test('request validation returns parsed values and rejects invalid input', async () => {
  const validationApp = express();
  validationApp.use(express.json());
  validationApp.post(
    '/validated',
    validateRequest({ body: z.object({ quantity: z.coerce.number().int().positive() }) }),
    (req, res) => res.json({ quantity: req.validated.body.quantity }),
  );
  validationApp.use(errorHandler);

  const validationServer = validationApp.listen(0);
  await new Promise((resolve) => validationServer.once('listening', resolve));
  const validationUrl = `http://127.0.0.1:${validationServer.address().port}/validated`;

  try {
    const validResponse = await fetch(validationUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ quantity: '2' }),
    });
    assert.deepEqual(await validResponse.json(), { quantity: 2 });

    const invalidResponse = await fetch(validationUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ quantity: '0' }),
    });
    const invalidBody = await invalidResponse.json();
    assert.equal(invalidResponse.status, 400);
    assert.equal(invalidBody.success, false);
    assert.equal(invalidBody.message, 'Request validation failed.');
    assert.equal(invalidBody.errors[0].path, 'body.quantity');
  } finally {
    await new Promise((resolve, reject) => {
      validationServer.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
