function mapEvent(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    eventDatetime: row.event_datetime,
    ticketPrice: row.ticket_price,
    availableSeats: row.available_seats,
  };
}

export function createEventRepository(db) {
  function findById(id) {
    const row = db.prepare('SELECT * FROM events WHERE id = ?').get(id);

    return mapEvent(row);
  }

  return {
    findById,

    create(event) {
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
        VALUES (
          @eventCode,
          @name,
          @venue,
          @category,
          @eventDatetime,
          @ticketPrice,
          @availableSeats
        )
      `,
        )
        .run(event);

      return findById(result.lastInsertRowid);
    },
  };
}
