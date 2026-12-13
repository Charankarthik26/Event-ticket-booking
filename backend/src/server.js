import 'dotenv/config';
import { createApp } from './app.js';
import { createDatabase } from './db/connection.js';
import { migrate } from './db/migrate.js';

const port = process.env.PORT || 3000;
const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must contain at least 32 characters');
}

const db = createDatabase(process.env.DATABASE_PATH || './data/events.db');

migrate(db);

const app = createApp({
  db,
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
});

const server = app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});

function shutdown() {
  server.close(() => {
    db.close();
  });
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
