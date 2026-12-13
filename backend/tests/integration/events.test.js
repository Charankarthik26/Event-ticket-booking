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
      algorithm: 'HS256',
      expiresIn: '1h',
    });

    customerToken = jwt.sign({ role: 'customer' }, secret, {
      subject: String(customer.lastInsertRowid),
      algorithm: 'HS256',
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

  // ==========================================
  // EVENT CREATION
  // ==========================================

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

  // ==========================================
  // UPCOMING EVENT LISTING
  // ==========================================

  describe('GET /api/events', () => {
    it('returns upcoming events', async () => {
      await createEvent().expect(201);

      const response = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body.events).toHaveLength(1);
      expect(response.body.events[0]).toMatchObject(validEvent);
    });

    it('returns an empty list when no events exist', async () => {
      const response = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body.events).toEqual([]);
    });

    it('excludes past events', async () => {
      const response = await createEvent().expect(201);

      db.prepare(
        `
        UPDATE events
        SET event_datetime = ?
        WHERE id = ?
      `,
      ).run('2000-01-01T00:00:00.000Z', response.body.event.id);

      const result = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(result.body.events).toEqual([]);
    });

    it('includes sold-out upcoming events', async () => {
      await createEvent({
        ...validEvent,
        availableSeats: 0,
      }).expect(201);

      const response = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200);

      expect(response.body.events).toHaveLength(1);
    });

    it('rejects unauthenticated requests', async () => {
      await request(app).get('/api/events').expect(401);
    });
  });

  // ==========================================
  // EVENT SEARCH AND FILTERING
  // ==========================================

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await createEvent().expect(201);

      await createEvent({
        ...validEvent,
        eventCode: 'EVT002',
        name: 'Music Festival',
        venue: 'Coimbatore',
        category: 'Music',
        ticketPrice: 99900,
      }).expect(201);
    });

    function search(query) {
      return request(app)
        .get('/api/events/search')
        .set('Authorization', `Bearer ${customerToken}`)
        .query(query);
    }

    it.each([
      { name: 'technology' },
      { venue: 'chennai' },
      { category: 'Technology' },
      { minPrice: 40000, maxPrice: 50000 },
      { name: 'conference', category: 'Technology' },
      { minPrice: 49900, maxPrice: 49900 },
    ])('filters events using %j', async (query) => {
      const response = await search(query).expect(200);

      expect(response.body.events).toHaveLength(1);
      expect(response.body.events[0].eventCode).toBe('EVT001');
    });

    it('returns an empty list for unmatched searches', async () => {
      const response = await search({
        name: 'Nonexistent',
      }).expect(200);

      expect(response.body.events).toEqual([]);
    });

    it('rejects invalid price ranges', async () => {
      await search({
        minPrice: 100000,
        maxPrice: 10000,
      }).expect(400);
    });

    it('filters by date range', async () => {
      const response = await search({
        fromDate: validEvent.eventDatetime,
        toDate: validEvent.eventDatetime,
      }).expect(200);

      expect(response.body.events).toHaveLength(2);
    });

    it('rejects invalid dates', async () => {
      await search({
        fromDate: 'invalid',
      }).expect(400);
    });

    it('treats SQL injection input as ordinary text', async () => {
      const response = await search({
        name: "' OR 1=1 --",
      }).expect(200);

      expect(response.body.events).toEqual([]);
    });
  });

  // ==========================================
  // EVENT UPDATE
  // ==========================================

  describe('PUT /api/events/:id', () => {
    let eventId;
    let updateData;

    beforeEach(async () => {
      const response = await createEvent().expect(201);

      eventId = response.body.event.id;

      updateData = {
        eventCode: validEvent.eventCode,
        name: 'Updated Conference',
        venue: validEvent.venue,
        category: validEvent.category,
        eventDatetime: validEvent.eventDatetime,
        ticketPrice: 59900,
      };
    });

    function update(id = eventId, data = updateData) {
      return request(app)
        .put(`/api/events/${id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(data);
    }

    it('allows administrators to update event details', async () => {
      const response = await update().expect(200);

      expect(response.body.event).toMatchObject(updateData);
      expect(response.body.event.availableSeats).toBe(100);
    });

    it('prevents customers from updating events', async () => {
      await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(updateData)
        .expect(403);
    });

    it('returns 404 for nonexistent events', async () => {
      await update(999999).expect(404);
    });

    it('rejects duplicate event codes', async () => {
      await createEvent({
        ...validEvent,
        eventCode: 'EVT002',
      }).expect(201);

      await update(eventId, {
        ...updateData,
        eventCode: 'EVT002',
      }).expect(409);
    });

    it('rejects invalid updates without changing the event', async () => {
      await update(eventId, {
        ...updateData,
        ticketPrice: -1,
      }).expect(400);

      const row = db.prepare('SELECT ticket_price FROM events WHERE id = ?').get(eventId);

      expect(row.ticket_price).toBe(validEvent.ticketPrice);
    });

    it('prevents direct modification of available seats', async () => {
      await update(eventId, {
        ...updateData,
        availableSeats: 500,
      }).expect(400);
    });

    it('rejects invalid event IDs', async () => {
      await update('invalid').expect(400);
    });
  });

  // ==========================================
  // EVENT DELETION
  // ==========================================

  describe('DELETE /api/events/:id', () => {
    let eventId;

    beforeEach(async () => {
      const response = await createEvent().expect(201);

      eventId = response.body.event.id;
    });

    function remove(id = eventId) {
      return request(app).delete(`/api/events/${id}`).set('Authorization', `Bearer ${adminToken}`);
    }

    it('allows administrators to delete unbooked events', async () => {
      await remove().expect(204);

      expect(db.prepare('SELECT * FROM events WHERE id = ?').get(eventId)).toBeUndefined();
    });

    it('prevents customers from deleting events', async () => {
      await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403);
    });

    it('returns 404 for nonexistent events', async () => {
      await remove(999999).expect(404);
    });

    it('preserves events with existing booking records', async () => {
      const user = db.prepare("SELECT id FROM users WHERE role = 'customer'").get();

      db.prepare(
        `
        INSERT INTO bookings (
          user_id,
          event_id,
          tickets,
          total_price
        )
        VALUES (?, ?, ?, ?)
      `,
      ).run(user.id, eventId, 1, 49900);

      await remove().expect(409);

      expect(db.prepare('SELECT * FROM events WHERE id = ?').get(eventId)).toBeDefined();
    });

    it('rejects invalid event IDs', async () => {
      await remove('invalid').expect(400);
    });
  });
});
