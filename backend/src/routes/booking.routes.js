import { Router } from 'express';

import { authenticate } from '../middleware/authenticate.js';

import { createBookingRepository } from '../repositories/booking.repository.js';

import { createEventRepository } from '../repositories/event.repository.js';

import { createBookingService } from '../services/booking.service.js';

import { createBookingController } from '../controllers/booking.controller.js';

export function createBookingRouter({ db, jwtSecret }) {
  const router = Router();

  const bookingRepository = createBookingRepository(db);
  const eventRepository = createEventRepository(db);

  const bookingService = createBookingService({
    bookingRepository,
    eventRepository,
  });

  const controller = createBookingController(bookingService);

  router.use(authenticate(jwtSecret));

  router.get('/me', controller.myBookings);
  router.post('/:id/cancel', controller.cancel);

  return router;
}
