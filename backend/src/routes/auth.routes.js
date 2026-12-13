import { Router } from 'express';
import { createUserRepository } from '../repositories/user.repository.js';
import { createAuthService } from '../services/auth.service.js';
import { createAuthController } from '../controllers/auth.controller.js';

export function createAuthRouter({ db }) {
  const router = Router();

  const userRepository = createUserRepository(db);
  const authService = createAuthService({ userRepository });
  const controller = createAuthController(authService);

  router.post('/register', controller.register);

  return router;
}
