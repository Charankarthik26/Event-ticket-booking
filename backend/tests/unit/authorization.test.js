import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { authenticate } from '../../src/middleware/authenticate.js';
import { authorize } from '../../src/middleware/authorize.js';

const secret = 'test-secret-only-for-automated-tests';

function createToken(role = 'customer', expiresIn = '1h') {
  return jwt.sign({ role }, secret, {
    subject: '1',
    algorithm: 'HS256',
    expiresIn,
  });
}

function createTestApp() {
  const app = express();

  app.get('/protected', authenticate(secret), (req, res) => {
    res.json({ user: req.user });
  });

  app.get('/admin', authenticate(secret), authorize('admin'), (_req, res) => {
    res.json({ message: 'Authorized' });
  });

  return app;
}

describe('Authentication middleware', () => {
  it('rejects requests without a token', async () => {
    await request(createTestApp()).get('/protected').expect(401);
  });

  it('rejects invalid tokens', async () => {
    await request(createTestApp())
      .get('/protected')
      .set('Authorization', 'Bearer invalid-token')
      .expect(401);
  });

  it('rejects expired tokens', async () => {
    await request(createTestApp())
      .get('/protected')
      .set('Authorization', `Bearer ${createToken('customer', '-1s')}`)
      .expect(401);
  });

  it('rejects malformed authorization headers', async () => {
    await request(createTestApp())
      .get('/protected')
      .set('Authorization', createToken())
      .expect(401);
  });

  it('attaches authenticated user information', async () => {
    const response = await request(createTestApp())
      .get('/protected')
      .set('Authorization', `Bearer ${createToken()}`)
      .expect(200);

    expect(response.body.user).toEqual({
      id: 1,
      role: 'customer',
    });
  });
});

describe('Authorization middleware', () => {
  it('prevents customers from accessing admin routes', async () => {
    await request(createTestApp())
      .get('/admin')
      .set('Authorization', `Bearer ${createToken()}`)
      .expect(403);
  });

  it('allows administrators to access admin routes', async () => {
    await request(createTestApp())
      .get('/admin')
      .set('Authorization', `Bearer ${createToken('admin')}`)
      .expect(200);
  });

  it('rejects unauthenticated admin requests', async () => {
    await request(createTestApp()).get('/admin').expect(401);
  });
});
