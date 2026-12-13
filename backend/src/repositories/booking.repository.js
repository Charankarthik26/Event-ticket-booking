function mapBooking(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: row.total_price,
    bookedAt: row.booked_at,
    status: row.status,
    event: {
      id: row.event_id,
      eventCode: row.event_code,
      name: row.name,
      venue: row.venue,
      category: row.category,
      eventDatetime: row.event_datetime,
    },
  };
}

const bookingSelect = `
  SELECT
    b.*,
    e.event_code,
    e.name,
    e.venue,
    e.category,
    e.event_datetime
  FROM bookings b
  JOIN events e ON e.id = b.event_id
`;

export function createBookingRepository(db) {
  function findById(id) {
    const row = db
      .prepare(
        `
      ${bookingSelect}
      WHERE b.id = ?
    `,
      )
      .get(id);

    return mapBooking(row);
  }

  return {
    findById,

    transaction(operation) {
      return db.transaction(operation).immediate();
    },

    findEvent(id) {
      return db
        .prepare(
          `
        SELECT * FROM events WHERE id = ?
      `,
        )
        .get(id);
    },

    decreaseSeats(eventId, tickets, now) {
      const result = db
        .prepare(
          `
        UPDATE events
        SET available_seats = available_seats - ?
        WHERE id = ?
          AND available_seats >= ?
          AND event_datetime > ?
      `,
        )
        .run(tickets, eventId, tickets, now);

      return result.changes === 1;
    },

    increaseSeats(eventId, seats) {
      const result = db
        .prepare(
          `
        UPDATE events
        SET available_seats = available_seats + ?
        WHERE id = ?
          AND available_seats <= ?
      `,
        )
        .run(seats, eventId, Number.MAX_SAFE_INTEGER - seats);

      return result.changes === 1;
    },

    create({ userId, eventId, tickets, totalPrice }) {
      const result = db
        .prepare(
          `
        INSERT INTO bookings (
          user_id,
          event_id,
          tickets,
          total_price,
          status
        )
        VALUES (?, ?, ?, ?, 'confirmed')
      `,
        )
        .run(userId, eventId, tickets, totalPrice);

      return findById(result.lastInsertRowid);
    },

    findByUser(userId) {
      return db
        .prepare(
          `
        ${bookingSelect}
        WHERE b.user_id = ?
        ORDER BY b.booked_at DESC, b.id DESC
      `,
        )
        .all(userId)
        .map(mapBooking);
    },

    markCancelled(id) {
      const result = db
        .prepare(
          `
        UPDATE bookings
        SET status = 'cancelled'
        WHERE id = ?
          AND status = 'confirmed'
      `,
        )
        .run(id);

      return result.changes === 1;
    },
  };
}
