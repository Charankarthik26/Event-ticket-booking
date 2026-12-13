import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createDatabase } from '../../src/db/connection.js';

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
