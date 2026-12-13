import 'dotenv/config';
import bcrypt from 'bcrypt';
import { createDatabase } from '../src/db/connection.js';
import { migrate } from '../src/db/migrate.js';
import { registerSchema } from '../src/validators/auth.validator.js';

const result = registerSchema.safeParse({
  name: process.env.ADMIN_NAME,
  email: process.env.ADMIN_EMAIL,
  password: process.env.ADMIN_PASSWORD,
});

if (!result.success) {
  console.error('Valid administrator credentials are required');
  process.exit(1);
}

const { name, email, password } = result.data;

const db = createDatabase(process.env.DATABASE_PATH || './data/events.db');

try {
  migrate(db);

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);

  if (existing) {
    throw new Error('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 12);

  db.prepare(
    `
    INSERT INTO users (name, email, password_hash, role)
    VALUES (?, ?, ?, 'admin')
  `,
  ).run(name, email, passwordHash);

  console.log('Administrator created successfully');
} finally {
  db.close();
}
