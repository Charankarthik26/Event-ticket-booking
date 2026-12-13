import { bookingSchema, addSeatsSchema, bookingIdSchema } from '../validators/booking.validator.js';

import { BookingError } from '../services/booking.service.js';

function validationError(res, message) {
  return res.status(400).json({
    error: {
      code: 'VALIDATION_ERROR',
      message,
    },
  });
}

function handleError(error, res, next) {
  if (error instanceof BookingError) {
    return res.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
      },
    });
  }

  return next(error);
}

export function createBookingController(bookingService) {
  return {
    book(req, res, next) {
      const id = bookingIdSchema.safeParse(req.params.id);
      const body = bookingSchema.safeParse(req.body);

      if (!id.success || !body.success) {
        return validationError(res, 'Invalid event ID or ticket quantity');
      }

      try {
        const booking = bookingService.book(req.user.id, id.data, body.data.tickets);

        return res.status(201).json({ booking });
      } catch (error) {
        return handleError(error, res, next);
      }
    },

    addSeats(req, res, next) {
      const id = bookingIdSchema.safeParse(req.params.id);
      const body = addSeatsSchema.safeParse(req.body);

      if (!id.success || !body.success) {
        return validationError(res, 'Invalid event ID or seat quantity');
      }

      try {
        const event = bookingService.addSeats(id.data, body.data.seats);

        return res.status(200).json({ event });
      } catch (error) {
        return handleError(error, res, next);
      }
    },

    myBookings(req, res, next) {
      try {
        const bookings = bookingService.myBookings(req.user.id);

        return res.status(200).json({ bookings });
      } catch (error) {
        return handleError(error, res, next);
      }
    },

    cancel(req, res, next) {
      const id = bookingIdSchema.safeParse(req.params.id);

      if (!id.success) {
        return validationError(res, 'Invalid booking ID');
      }

      try {
        const booking = bookingService.cancel(req.user.id, id.data);

        return res.status(200).json({ booking });
      } catch (error) {
        return handleError(error, res, next);
      }
    },
  };
}
