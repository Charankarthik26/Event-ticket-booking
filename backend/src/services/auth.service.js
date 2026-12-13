import bcrypt from 'bcrypt';

export function createAuthService({ userRepository }) {
  return {
    async register({ name, email, password }) {
      const passwordHash = await bcrypt.hash(password, 12);

      return userRepository.create({
        name,
        email,
        passwordHash,
      });
    },
  };
}
