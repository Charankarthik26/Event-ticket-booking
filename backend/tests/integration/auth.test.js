import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { createApp } from '../../src/app.js';
import { createDatabase } from '../../src/db/connection.js';
import { migrate } from '../../src/db/migrate.js';

describe('Authentication API', () => {
  let db;
  let app;

  const validUser = {
    name: 'Test User',
    email: 'user@example.com',
    password: 'Password123!',
  };

  beforeEach(() => {
    db = createDatabase(':memory:');
    migrate(db);

    app = createApp({
      db,
      jwtSecret: 'test-secret-only-for-automated-tests',
    });
  });

  afterEach(() => {
    db?.close();
  });

  describe('POST /api/auth/register', () => {
    it('registers a customer successfully', async () => {
      const response = await request(app).post('/api/auth/register').send(validUser).expect(201);

      expect(response.body.user).toMatchObject({
        name: validUser.name,
        email: validUser.email,
        role: 'customer',
      });

      describe('POST /api/auth/login', () => {
        beforeEach(async () => {
          await request(app).post('/api/auth/register').send(validUser).expect(201);
        });

        it('returns a signed JWT for valid credentials', async () => {
          const response = await request(app)
            .post('/api/auth/login')
            .send({
              email: validUser.email,
              password: validUser.password,
            })
            .expect(200);

          expect(response.body.token).toBeTypeOf('string');

          const payload = jwt.verify(response.body.token, 'test-secret-only-for-automated-tests', {
            algorithms: ['HS256'],
          });

          expect(payload.sub).toBe(String(response.body.user.id));
          expect(payload.role).toBe('customer');
          expect(payload.exp).toBeGreaterThan(payload.iat);
          expect(response.body.user.password_hash).toBeUndefined();
        });

        it('rejects an incorrect password', async () => {
          await request(app)
            .post('/api/auth/login')
            .send({
              email: validUser.email,
              password: 'WrongPassword!',
            })
            .expect(401);
        });

        it('rejects an unregistered email', async () => {
          await request(app)
            .post('/api/auth/login')
            .send({
              email: 'unknown@example.com',
              password: validUser.password,
            })
            .expect(401);
        });

        it('rejects missing credentials', async () => {
          await request(app).post('/api/auth/login').send({}).expect(400);
        });

        it('supports case-insensitive email login', async () => {
          await request(app)
            .post('/api/auth/login')
            .send({
              email: 'USER@EXAMPLE.COM',
              password: validUser.password,
            })
            .expect(200);
        });
      });

      expect(response.body.user.id).toBeDefined();
      expect(response.body.user.password).toBeUndefined();
      expect(response.body.user.password_hash).toBeUndefined();
    });

    it('stores a hashed password instead of plain text', async () => {
      await request(app).post('/api/auth/register').send(validUser).expect(201);

      const user = db
        .prepare('SELECT password_hash FROM users WHERE email = ?')
        .get(validUser.email);

      expect(user.password_hash).not.toBe(validUser.password);

      expect(await bcrypt.compare(validUser.password, user.password_hash)).toBe(true);
    });

    it('rejects duplicate emails regardless of case', async () => {
      await request(app).post('/api/auth/register').send(validUser).expect(201);

      await request(app)
        .post('/api/auth/register')
        .send({
          ...validUser,
          email: 'USER@example.com',
        })
        .expect(409);

      const result = db.prepare('SELECT COUNT(*) AS count FROM users').get();

      expect(result.count).toBe(1);
    });

    it.each([
      ['missing name', { name: undefined }],
      ['empty name', { name: '   ' }],
      ['invalid email', { email: 'invalid-email' }],
      ['missing email', { email: undefined }],
      ['short password', { password: '123' }],
      ['missing password', { password: undefined }],
      ['oversized password', { password: 'a'.repeat(73) }],
    ])('rejects %s', async (_description, changes) => {
      await request(app)
        .post('/api/auth/register')
        .send({ ...validUser, ...changes })
        .expect(400);

      const result = db.prepare('SELECT COUNT(*) AS count FROM users').get();

      expect(result.count).toBe(0);
    });

    it('prevents public registration as an administrator', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({
          ...validUser,
          role: 'admin',
        })
        .expect(400);

      const result = db.prepare('SELECT COUNT(*) AS count FROM users').get();

      expect(result.count).toBe(0);
    });

    it('normalizes email and trims the user name', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          ...validUser,
          name: '  Test User  ',
          email: '  USER@EXAMPLE.COM  ',
        })
        .expect(201);

      expect(response.body.user.name).toBe('Test User');
      expect(response.body.user.email).toBe('user@example.com');
    });
  });
});
