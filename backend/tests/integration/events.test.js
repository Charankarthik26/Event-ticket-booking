import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { createDatabase } from '../../src/db/connection.js';
import { migrate } from '../../src/db/migrate.js';

const secret = 'test-secret-only-for-automated-tests';

describe('Event Management API', () => {
  let db;
  let app;
  let adminToken;
  let customerToken;
  let validEvent;

  beforeEach(() => {
    db = createDatabase(':memory:');
    migrate(db);

    const insertUser = db.prepare(`
      INSERT INTO users (name, email, password_hash, role)
      VALUES (?, ?, ?, ?)
    `);

    const admin = insertUser.run('Admin', 'admin@example.com', 'test-hash', 'admin');

    const customer = insertUser.run('Customer', 'customer@example.com', 'test-hash', 'customer');

    adminToken = jwt.sign({ role: 'admin' }, secret, {
      subject: String(admin.lastInsertRowid),
      expiresIn: '1h',
    });

    customerToken = jwt.sign({ role: 'customer' }, secret, {
      subject: String(customer.lastInsertRowid),
      expiresIn: '1h',
    });

    app = createApp({ db, jwtSecret: secret });

    validEvent = {
      eventCode: 'EVT001',
      name: 'Technology Conference',
      venue: 'Chennai Trade Centre',
      category: 'Technology',
      eventDatetime: new Date(Date.now() + 86400000 * 30).toISOString(),
      ticketPrice: 49900,
      availableSeats: 100,
    };
  });

  afterEach(() => {
    db?.close();
  });

  function createEvent(data = validEvent) {
    return request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send(data);
  }

  describe('POST /api/events', () => {
    it('allows an administrator to create an event', async () => {
      const response = await createEvent().expect(201);

      expect(response.body.event).toMatchObject(validEvent);
      expect(response.body.event.id).toBeDefined();

      const result = db.prepare('SELECT COUNT(*) AS count FROM events').get();

      expect(result.count).toBe(1);
    });

    it('rejects unauthenticated requests', async () => {
      await request(app).post('/api/events').send(validEvent).expect(401);
    });

    it('prevents customers from creating events', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validEvent)
        .expect(403);
    });

    it('rejects duplicate event codes regardless of case', async () => {
      await createEvent().expect(201);

      await createEvent({
        ...validEvent,
        eventCode: 'evt001',
      }).expect(409);

      expect(db.prepare('SELECT COUNT(*) AS count FROM events').get().count).toBe(1);
    });

    it.each([
      ['missing name', { name: undefined }],
      ['empty venue', { venue: ' ' }],
      ['empty category', { category: '' }],
      ['missing code', { eventCode: undefined }],
      ['negative price', { ticketPrice: -1 }],
      ['fractional price', { ticketPrice: 1.5 }],
      ['negative seats', { availableSeats: -1 }],
      ['fractional seats', { availableSeats: 1.5 }],
      ['invalid date', { eventDatetime: 'invalid' }],
      ['past date', { eventDatetime: '2000-01-01T00:00:00Z' }],
    ])('rejects %s', async (_description, changes) => {
      await createEvent({
        ...validEvent,
        ...changes,
      }).expect(400);

      expect(db.prepare('SELECT COUNT(*) AS count FROM events').get().count).toBe(0);
    });

    it('allows free events with zero available seats', async () => {
      await createEvent({
        ...validEvent,
        ticketPrice: 0,
        availableSeats: 0,
      }).expect(201);
    });
  });
});
