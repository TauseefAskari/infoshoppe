import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { test } from 'node:test';
import { provisionAdmin } from '../services/adminProvisioningService.js';
import { loginSchema, registerSchema } from '../validators/authValidators.js';

test('public registration rejects attempts to submit a role', () => {
  const result = registerSchema.safeParse({
    name: 'Customer',
    email: 'customer@example.com',
    password: 'a-secure-password',
    role: 'admin',
  });
  assert.equal(result.success, false);
});

test('customer registration and login accept passwords of 8 characters and reject shorter ones', () => {
  const credentials = [
    [registerSchema, { name: 'Customer', email: 'customer@example.com' }],
    [loginSchema, { email: 'customer@example.com' }],
  ];

  for (const [schema, values] of credentials) {
    assert.equal(schema.safeParse({ ...values, password: '1234567' }).success, false);
    assert.equal(schema.safeParse({ ...values, password: '12345678' }).success, true);
  }
});

test('admin provisioning creates an admin with a hashed password', async () => {
  let created;
  const userModel = {
    findOne: async () => null,
    create: async (value) => { created = value; return value; },
  };

  const result = await provisionAdmin({
    email: ' Admin@Example.com ',
    password: 'long-admin-password',
    userModel,
  });

  assert.equal(result.created, true);
  assert.equal(created.email, 'admin@example.com');
  assert.equal(created.role, 'admin');
  assert.notEqual(created.passwordHash, 'long-admin-password');
  assert.equal(await bcrypt.compare('long-admin-password', created.passwordHash), true);
});

test('admin provisioning accepts an 8-character password and rejects shorter passwords', async () => {
  const userModel = {
    findOne: async () => null,
    create: async (value) => value,
  };

  await assert.rejects(
    provisionAdmin({ email: 'admin@example.com', password: '1234567', userModel }),
    { statusCode: 400 },
  );
  const result = await provisionAdmin({
    email: 'admin@example.com',
    password: '12345678',
    userModel,
  });

  assert.equal(await bcrypt.compare('12345678', result.user.passwordHash), true);
});

test('admin provisioning never promotes an existing customer account', async () => {
  const customer = { role: 'customer', save: async () => assert.fail('customer must not be changed') };
  const userModel = {
    findOne: async () => customer,
    create: async () => assert.fail('must not create a duplicate'),
  };

  await assert.rejects(
    provisionAdmin({ email: 'customer@example.com', password: 'long-admin-password', userModel }),
    { statusCode: 409 },
  );
  assert.equal(customer.role, 'customer');
});

test('admin provisioning rotates an existing admin password and reactivates the account', async () => {
  const existingAdmin = {
    role: 'admin',
    isActive: false,
    passwordHash: 'old-hash',
    save: async () => {},
  };
  const result = await provisionAdmin({
    email: 'admin@example.com',
    password: 'new-admin-password',
    userModel: { findOne: async () => existingAdmin },
  });

  assert.equal(result.created, false);
  assert.equal(existingAdmin.isActive, true);
  assert.equal(await bcrypt.compare('new-admin-password', existingAdmin.passwordHash), true);
});
