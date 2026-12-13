import { readFileSync } from 'node:fs';

export function migrate(db) {
  const sql = readFileSync(new URL('./migrations/001_initial.sql', import.meta.url), 'utf8');

  db.transaction(() => {
    db.exec(sql);
  })();
}
