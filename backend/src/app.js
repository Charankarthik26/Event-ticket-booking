import express from 'express';
import { createEventRouter } from './routes/event.routes.js';
import cors from 'cors';

import { createAuthRouter } from './routes/auth.routes.js';

export function createApp({ db, jwtSecret, jwtExpiresIn = '24h' } = {}) {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
    }),
  );

  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  if (db) {
    app.use(
      '/api/auth',
      createAuthRouter({
        db,
        jwtSecret,
        jwtExpiresIn,
      }),
    );
    app.use('/api/events', createEventRouter({ db, jwtSecret }));
  }

  app.use((error, _req, res, _next) => {
    if (error.type === 'entity.parse.failed') {
      return res.status(400).json({
        error: {
          code: 'INVALID_JSON',
          message: 'Invalid JSON request body',
        },
      });
    }

    return res.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred',
      },
    });
  });

  return app;
}

export default createApp();
