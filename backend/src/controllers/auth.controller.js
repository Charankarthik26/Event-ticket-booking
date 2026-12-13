import { registerSchema, loginSchema } from '../validators/auth.validator.js';

export function createAuthController(authService) {
  return {
    async register(req, res, next) {
      const result = registerSchema.safeParse(req.body);

      if (!result.success) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid registration details',
          },
        });
      }

      try {
        const user = await authService.register(result.data);

        return res.status(201).json({ user });
      } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
          return res.status(409).json({
            error: {
              code: 'EMAIL_ALREADY_EXISTS',
              message: 'Email is already registered',
            },
          });
        }

        return next(error);
      }
    },

    async login(req, res, next) {
      const result = loginSchema.safeParse(req.body);

      if (!result.success) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid login details',
          },
        });
      }

      try {
        const session = await authService.login(result.data);

        if (!session) {
          return res.status(401).json({
            error: {
              code: 'INVALID_CREDENTIALS',
              message: 'Invalid email or password',
            },
          });
        }

        return res.status(200).json(session);
      } catch (error) {
        return next(error);
      }
    },
  };
}
