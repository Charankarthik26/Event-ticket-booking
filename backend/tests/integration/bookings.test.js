import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app.js';
import { createDatabase } from '../../src/db/connection.js';
import { migrate } from '../../src/db/migrate.js';

describe('Booking API', () => {
  const jwtSecret = 'test-secret-only-for-automated-tests';

  let db;
  let app;
  let eventId;
  let customerId;
  let customerToken;
  let otherToken;
  let adminToken;

  function createUser(email, role) {
    const result = db
      .prepare(
        `
      INSERT INTO users (name, email, password_hash, role)
      VALUES (?, ?, ?, ?)
    `,
      )
      .run('Test User', email, 'test-hash', role);

    const id = Number(result.lastInsertRowid);

    const token = jwt.sign({ role }, jwtSecret, {
      subject: String(id),
      algorithm: 'HS256',
      expiresIn: '1h',
    });

    return { id, token };
  }

  beforeEach(() => {
    db = createDatabase();
    migrate(db);

    const customer = createUser('customer@example.com', 'customer');

    customerId = customer.id;
    customerToken = customer.token;

    otherToken = createUser('other@example.com', 'customer').token;

    adminToken = createUser('admin@example.com', 'admin').token;

    const result = db
      .prepare(
        `
      INSERT INTO events (
        event_code,
        name,
        venue,
        category,
        event_datetime,
        ticket_price,
        available_seats
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
      )
      .run(
        'EVT001',
        'Technology Conference',
        'Chennai',
        'Technology',
        new Date(Date.now() + 86400000).toISOString(),
        50000,
        10,
      );

    eventId = Number(result.lastInsertRowid);

    app = createApp({ db, jwtSecret });
  });

  afterEach(() => {
    db?.close();
  });

  function book(tickets, token = customerToken, id = eventId) {
    return request(app)
      .post(`/api/events/${id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets });
  }

  function addSeats(seats, token = adminToken, id = eventId) {
    return request(app)
      .post(`/api/events/${id}/add-seats`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seats });
  }

  function cancel(id, token = customerToken) {
    return request(app).post(`/api/bookings/${id}/cancel`).set('Authorization', `Bearer ${token}`);
  }

  function myBookings(token = customerToken) {
    return request(app).get('/api/bookings/me').set('Authorization', `Bearer ${token}`);
  }

  function availableSeats() {
    return db
      .prepare(
        `
      SELECT available_seats
      FROM events
      WHERE id = ?
    `,
      )
      .get(eventId).available_seats;
  }

  function bookingCount() {
    return db
      .prepare(
        `
      SELECT COUNT(*) AS count FROM bookings
    `,
      )
      .get().count;
  }

  describe('POST /api/events/:id/book', () => {
    it('books tickets and decreases available seats', async () => {
      const response = await book(3).expect(201);

      expect(response.body.booking).toMatchObject({
        userId: customerId,
        eventId,
        tickets: 3,
        totalPrice: 150000,
        status: 'confirmed',
      });

      expect(response.body.booking.id).toBeDefined();
      expect(response.body.booking.bookedAt).toBeDefined();
      expect(availableSeats()).toBe(7);
      expect(bookingCount()).toBe(1);
    });

    it('allows booking all remaining seats', async () => {
      await book(10).expect(201);

      expect(availableSeats()).toBe(0);
    });

    it('rejects booking more seats than available', async () => {
      await book(11).expect(409);

      expect(availableSeats()).toBe(10);
      expect(bookingCount()).toBe(0);
    });

    it.each([0, -1, 1.5, '2', null, undefined])(
      'rejects invalid ticket quantity %s',
      async (tickets) => {
        await book(tickets).expect(400);

        expect(availableSeats()).toBe(10);
        expect(bookingCount()).toBe(0);
      },
    );

    it('rejects booking a nonexistent event', async () => {
      await book(1, customerToken, 99999).expect(404);
      expect(bookingCount()).toBe(0);
    });

    it('rejects invalid event IDs', async () => {
      await book(1, customerToken, 'abc').expect(400);
    });

    it('rejects unauthenticated booking', async () => {
      await request(app).post(`/api/events/${eventId}/book`).send({ tickets: 1 }).expect(401);

      expect(bookingCount()).toBe(0);
    });

    it('rejects booking past events', async () => {
      db.prepare(
        `
        UPDATE events SET event_datetime = ?
        WHERE id = ?
      `,
      ).run(new Date(Date.now() - 86400000).toISOString(), eventId);

      await book(1).expect(409);

      expect(availableSeats()).toBe(10);
      expect(bookingCount()).toBe(0);
    });

    it('rejects booking a sold-out event', async () => {
      await book(10).expect(201);
      await book(1).expect(409);

      expect(availableSeats()).toBe(0);
      expect(bookingCount()).toBe(1);
    });

    it('preserves the original booking price', async () => {
      const response = await book(2).expect(201);

      db.prepare(
        `
        UPDATE events SET ticket_price = ?
        WHERE id = ?
      `,
      ).run(90000, eventId);

      const row = db
        .prepare(
          `
        SELECT total_price FROM bookings WHERE id = ?
      `,
        )
        .get(response.body.booking.id);

      expect(row.total_price).toBe(100000);
    });

    it('prevents overbooking from competing requests', async () => {
      const responses = await Promise.all([book(7), book(7, otherToken)]);

      expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);

      expect(availableSeats()).toBe(3);
      expect(bookingCount()).toBe(1);
    });

    it('rolls back seat changes if booking insertion fails', async () => {
      db.exec(`
        CREATE TRIGGER reject_booking
        BEFORE INSERT ON bookings
        BEGIN
          SELECT RAISE(ABORT, 'Simulated booking failure');
        END;
      `);

      await book(2).expect(500);

      expect(availableSeats()).toBe(10);
      expect(bookingCount()).toBe(0);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows an administrator to add seats', async () => {
      const response = await addSeats(5).expect(200);

      expect(response.body.event.availableSeats).toBe(15);
      expect(availableSeats()).toBe(15);
    });

    it('allows replenishing a sold-out event', async () => {
      await book(10).expect(201);
      await addSeats(4).expect(200);

      expect(availableSeats()).toBe(4);
    });

    it('prevents customers from adding seats', async () => {
      await addSeats(5, customerToken).expect(403);

      expect(availableSeats()).toBe(10);
    });

    it('rejects unauthenticated requests', async () => {
      await request(app).post(`/api/events/${eventId}/add-seats`).send({ seats: 5 }).expect(401);
    });

    it.each([0, -5, 1.5, '5', null, undefined])(
      'rejects invalid seat quantity %s',
      async (seats) => {
        await addSeats(seats).expect(400);

        expect(availableSeats()).toBe(10);
      },
    );

    it('rejects nonexistent events', async () => {
      await addSeats(5, adminToken, 99999).expect(404);
    });

    it('rejects invalid event IDs', async () => {
      await addSeats(5, adminToken, 'abc').expect(400);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns an empty array without bookings', async () => {
      const response = await myBookings().expect(200);

      expect(response.body.bookings).toEqual([]);
    });

    it('returns only the authenticated user bookings', async () => {
      await book(2).expect(201);
      await book(1, otherToken).expect(201);

      const response = await myBookings().expect(200);

      expect(response.body.bookings).toHaveLength(1);

      expect(response.body.bookings[0]).toMatchObject({
        userId: customerId,
        eventId,
        tickets: 2,
        totalPrice: 100000,
        status: 'confirmed',
        event: {
          name: 'Technology Conference',
          venue: 'Chennai',
        },
      });
    });

    it('includes cancelled bookings in booking history', async () => {
      const response = await book(2).expect(201);

      await cancel(response.body.booking.id).expect(200);

      const history = await myBookings().expect(200);

      expect(history.body.bookings[0].status).toBe('cancelled');
    });

    it('rejects unauthenticated requests', async () => {
      await request(app).get('/api/bookings/me').expect(401);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    let bookingId;

    beforeEach(async () => {
      const response = await book(3).expect(201);

      bookingId = response.body.booking.id;
    });

    it('cancels a booking and restores seats', async () => {
      const response = await cancel(bookingId).expect(200);

      expect(response.body.booking.status).toBe('cancelled');
      expect(availableSeats()).toBe(10);
      expect(bookingCount()).toBe(1);
    });

    it('prevents cancellation by another customer', async () => {
      await cancel(bookingId, otherToken).expect(403);

      expect(availableSeats()).toBe(7);
    });

    it('prevents administrators cancelling another user booking', async () => {
      await cancel(bookingId, adminToken).expect(403);

      expect(availableSeats()).toBe(7);
    });

    it('prevents repeated cancellation and seat restoration', async () => {
      await cancel(bookingId).expect(200);
      await cancel(bookingId).expect(409);

      expect(availableSeats()).toBe(10);
    });

    it('rejects cancellation after the event starts', async () => {
      db.prepare(
        `
        UPDATE events SET event_datetime = ?
        WHERE id = ?
      `,
      ).run(new Date(Date.now() - 1000).toISOString(), eventId);

      await cancel(bookingId).expect(409);

      expect(availableSeats()).toBe(7);
    });

    it('rejects nonexistent bookings', async () => {
      await cancel(99999).expect(404);
    });

    it('rejects invalid booking IDs', async () => {
      await cancel('abc').expect(400);
    });

    it('rejects unauthenticated cancellation', async () => {
      await request(app).post(`/api/bookings/${bookingId}/cancel`).expect(401);
    });

    it('restores seats only once for competing cancellations', async () => {
      const responses = await Promise.all([cancel(bookingId), cancel(bookingId)]);

      expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);

      expect(availableSeats()).toBe(10);
    });

    it('rolls back cancellation when seat restoration fails', async () => {
      db.exec(`
        CREATE TRIGGER reject_seat_restore
        BEFORE UPDATE OF available_seats ON events
        BEGIN
          SELECT RAISE(ABORT, 'Simulated restoration failure');
        END;
      `);

      await cancel(bookingId).expect(500);

      const booking = db
        .prepare(
          `
        SELECT status FROM bookings WHERE id = ?
      `,
        )
        .get(bookingId);

      expect(booking.status).toBe('confirmed');
      expect(availableSeats()).toBe(7);
    });
  });
});
