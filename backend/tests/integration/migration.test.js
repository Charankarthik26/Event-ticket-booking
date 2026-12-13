import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createDatabase } from '../../src/db/connection.js';
import { migrate } from '../../src/db/migrate.js';

describe('Database migrations', () => {
  let db;

  beforeEach(() => {
    db = createDatabase();
    migrate(db);
  });

  afterEach(() => {
    db?.close();
  });

  it('creates all required tables', () => {
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((table) => table.name);

    expect(tables).toEqual(expect.arrayContaining(['users', 'events', 'bookings']));
  });

  it('can run migrations repeatedly without errors', () => {
    expect(() => migrate(db)).not.toThrow();
  });

  it('rejects duplicate user emails', () => {
    const insert = db.prepare(`
      INSERT INTO users (name, email, password_hash)
      VALUES (?, ?, ?)
    `);

    insert.run('User One', 'user@example.com', 'hash');

    expect(() => insert.run('User Two', 'USER@example.com', 'hash')).toThrow();
  });

  it('assigns the customer role by default', () => {
    db.prepare(
      `
      INSERT INTO users (name, email, password_hash)
      VALUES (?, ?, ?)
    `,
    ).run('Test User', 'user@example.com', 'hash');

    const user = db.prepare('SELECT role FROM users').get();

    expect(user.role).toBe('customer');
  });

  it('rejects invalid user roles', () => {
    expect(() =>
      db
        .prepare(
          `
        INSERT INTO users (name, email, password_hash, role)
        VALUES (?, ?, ?, ?)
      `,
        )
        .run('Test User', 'user@example.com', 'hash', 'superuser'),
    ).toThrow();
  });

  it('rejects bookings with nonexistent users and events', () => {
    expect(() =>
      db
        .prepare(
          `
        INSERT INTO bookings
          (user_id, event_id, tickets, total_price)
        VALUES (?, ?, ?, ?)
      `,
        )
        .run(999, 999, 1, 50000),
    ).toThrow();
  });
});
