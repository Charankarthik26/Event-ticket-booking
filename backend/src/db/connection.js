import Database from 'better-sqlite3';

export function createDatabase(filename = ':memory:') {
  const db = new Database(filename);

  db.pragma('foreign_keys = ON');

  return db;
}
