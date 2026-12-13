import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createDatabase } from '../../src/db/connection.js';

describe('Database connection', () => {
  let db;

  describe('Database persistence', () => {
    it('preserves data after closing and reopening the database', () => {
      const directory = mkdtempSync(join(tmpdir(), 'ticket-booking-'));
      const filename = join(directory, 'nested', 'test.db');

      let db;

      try {
        db = createDatabase(filename);

        db.exec('CREATE TABLE sample (value TEXT)');
        db.prepare('INSERT INTO sample VALUES (?)').run('persistent');

        db.close();

        db = createDatabase(filename);

        const result = db.prepare('SELECT value FROM sample').get();

        expect(result.value).toBe('persistent');
      } finally {
        if (db?.open) {
          db.close();
        }

        rmSync(directory, {
          recursive: true,
          force: true,
        });
      }
    });
  });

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
