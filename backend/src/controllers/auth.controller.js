import { registerSchema } from '../validators/auth.validator.js';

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
  };
}
