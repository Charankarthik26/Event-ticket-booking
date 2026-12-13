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

    search(filters = {}) {
      const conditions = ['event_datetime > ?'];
      const parameters = [new Date().toISOString()];

      for (const field of ['name', 'venue', 'category']) {
        if (filters[field]) {
          conditions.push(`instr(lower(${field}), lower(?)) > 0`);

          parameters.push(filters[field]);
        }
      }

      if (filters.minPrice !== undefined) {
        conditions.push('ticket_price >= ?');
        parameters.push(filters.minPrice);
      }

      if (filters.maxPrice !== undefined) {
        conditions.push('ticket_price <= ?');
        parameters.push(filters.maxPrice);
      }

      if (filters.fromDate) {
        conditions.push('event_datetime >= ?');
        parameters.push(filters.fromDate);
      }

      if (filters.toDate) {
        conditions.push('event_datetime <= ?');
        parameters.push(filters.toDate);
      }

      return db
        .prepare(
          `
          SELECT * FROM events
          WHERE ${conditions.join(' AND ')}
          ORDER BY event_datetime ASC, id ASC
        `,
        )
        .all(...parameters)
        .map(mapEvent);
    },

    update(id, event) {
      const result = db
        .prepare(
          `
        UPDATE events
        SET
          event_code = @eventCode,
          name = @name,
          venue = @venue,
          category = @category,
          event_datetime = @eventDatetime,
          ticket_price = @ticketPrice
        WHERE id = @id
      `,
        )
        .run({
          ...event,
          id,
        });

      if (result.changes === 0) {
        return null;
      }

      return findById(id);
    },

    remove(id) {
      const result = db.prepare('DELETE FROM events WHERE id = ?').run(id);

      return result.changes > 0;
    },
  };
}
