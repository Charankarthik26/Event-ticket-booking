import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createDatabase } from '../../src/db/connection.js';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
describe('Database connection', () => {
  let db;

  beforeEach(() => {
    db = createDatabase(':memory:');
  });

  afterEach(() => {
    db?.close();
  });

  it('opens a working SQLite database', () => {
    const result = db.prepare('SELECT 1 AS value').get();

    expect(result.value).toBe(1);
  });

  it('enables foreign key enforcement', () => {
    const result = db.pragma('foreign_keys', {
      simple: true,
    });

    expect(result).toBe(1);
  });
});
it('creates missing database directories and persists data', () => {
  const directory = mkdtempSync(join(tmpdir(), 'event-booking-'));
  const filename = join(directory, 'nested', 'test.db');

  let persistentDb;

  try {
    persistentDb = createDatabase(filename);

    persistentDb.exec(`
      CREATE TABLE sample (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL
      )
    `);

    persistentDb.prepare('INSERT INTO sample (name) VALUES (?)').run('Persistent data');

    persistentDb.close();

    persistentDb = createDatabase(filename);

    const row = persistentDb.prepare('SELECT name FROM sample').get();

    expect(row.name).toBe('Persistent data');
  } finally {
    if (persistentDb?.open) {
      persistentDb.close();
    }

    rmSync(directory, { recursive: true, force: true });
  }
});
