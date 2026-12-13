import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

export function createAuthService({ userRepository, jwtSecret, jwtExpiresIn = '24h' }) {
  return {
    async register({ name, email, password }) {
      const passwordHash = await bcrypt.hash(password, 12);

      return userRepository.create({
        name,
        email,
        passwordHash,
      });
    },

    async login({ email, password }) {
      const user = userRepository.findByEmail(email);

      if (!user) {
        return null;
      }

      const validPassword = await bcrypt.compare(password, user.password_hash);

      if (!validPassword) {
        return null;
      }

      const token = jwt.sign({ role: user.role }, jwtSecret, {
        subject: String(user.id),
        algorithm: 'HS256',
        expiresIn: jwtExpiresIn,
      });

      return {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      };
    },
  };
}
