import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export function createDatabase(filename = ':memory:') {
  if (filename !== ':memory:') {
    mkdirSync(dirname(filename), {
      recursive: true,
    });
  }

  const db = new Database(filename);

  db.pragma('foreign_keys = ON');

  return db;
}
