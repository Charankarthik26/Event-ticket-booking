export class BookingError extends Error {
  constructor(status, code, message) {
    super(message);

    this.name = 'BookingError';
    this.status = status;
    this.code = code;
  }
}

export function createBookingService({ bookingRepository, eventRepository }) {
  function requireEvent(eventId) {
    const event = bookingRepository.findEvent(eventId);

    if (!event) {
      throw new BookingError(404, 'EVENT_NOT_FOUND', 'Event not found');
    }

    return event;
  }

  return {
    book(userId, eventId, tickets) {
      return bookingRepository.transaction(() => {
        const event = requireEvent(eventId);
        const now = new Date().toISOString();

        if (event.event_datetime <= now) {
          throw new BookingError(
            409,
            'EVENT_STARTED',
            'Cannot book an event that has already started',
          );
        }

        if (tickets > event.available_seats) {
          throw new BookingError(409, 'INSUFFICIENT_SEATS', 'Not enough seats available');
        }

        const totalPrice = tickets * event.ticket_price;

        if (!Number.isSafeInteger(totalPrice)) {
          throw new BookingError(
            400,
            'INVALID_TOTAL_PRICE',
            'Booking total exceeds the supported amount',
          );
        }

        const updated = bookingRepository.decreaseSeats(eventId, tickets, now);

        if (!updated) {
          throw new BookingError(409, 'BOOKING_CONFLICT', 'Event availability has changed');
        }

        return bookingRepository.create({
          userId,
          eventId,
          tickets,
          totalPrice,
        });
      });
    },

    addSeats(eventId, seats) {
      return bookingRepository.transaction(() => {
        requireEvent(eventId);

        const updated = bookingRepository.increaseSeats(eventId, seats);

        if (!updated) {
          throw new BookingError(
            409,
            'SEAT_LIMIT_EXCEEDED',
            'Seat count exceeds the supported limit',
          );
        }

        return eventRepository.findById(eventId);
      });
    },

    myBookings(userId) {
      return bookingRepository.findByUser(userId);
    },

    cancel(userId, bookingId) {
      return bookingRepository.transaction(() => {
        const booking = bookingRepository.findById(bookingId);

        if (!booking) {
          throw new BookingError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
        }

        if (booking.userId !== userId) {
          throw new BookingError(403, 'FORBIDDEN', 'You can only cancel your own bookings');
        }

        if (booking.status !== 'confirmed') {
          throw new BookingError(
            409,
            'BOOKING_ALREADY_CANCELLED',
            'Booking has already been cancelled',
          );
        }

        const now = new Date().toISOString();

        if (booking.event.eventDatetime <= now) {
          throw new BookingError(409, 'EVENT_STARTED', 'Cannot cancel after the event has started');
        }

        const cancelled = bookingRepository.markCancelled(bookingId);

        if (!cancelled) {
          throw new BookingError(409, 'CANCELLATION_CONFLICT', 'Booking status has changed');
        }

        const restored = bookingRepository.increaseSeats(booking.eventId, booking.tickets);

        if (!restored) {
          throw new BookingError(409, 'SEAT_RESTORE_FAILED', 'Unable to restore event seats');
        }

        return bookingRepository.findById(bookingId);
      });
    },
  };
}
