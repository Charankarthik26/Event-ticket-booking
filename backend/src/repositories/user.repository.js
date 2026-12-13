export function createUserRepository(db) {
  return {
    findByEmail(email) {
      return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    },

    create({ name, email, passwordHash }) {
      const result = db
        .prepare(
          `
        INSERT INTO users (name, email, password_hash)
        VALUES (?, ?, ?)
      `,
        )
        .run(name, email, passwordHash);

      return db
        .prepare(
          `
        SELECT id, name, email, role
        FROM users
        WHERE id = ?
      `,
        )
        .get(result.lastInsertRowid);
    },
  };
}
