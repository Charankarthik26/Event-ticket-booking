import { useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatPrice, isUpcoming } from '../utils/format';

export default function EventCard({ event, onBooked }) {
  const { token } = useAuth();

  const [tickets, setTickets] = useState('1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const upcoming = isUpcoming(event.eventDatetime);
  const soldOut = event.availableSeats === 0;

  const quantity = Number(tickets);

  const validQuantity =
    Number.isSafeInteger(quantity) && quantity > 0 && quantity <= event.availableSeats;

  async function book() {
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await api(`/events/${event.id}/book`, {
        method: 'POST',
        token,
        body: { tickets: quantity },
      });

      setSuccess('Booking confirmed!');
      setTickets('1');

      await onBooked();
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <article className="panel overflow-hidden">
      <div className="event-banner">
        <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
          {event.category}
        </span>

        <span className="text-sm text-indigo-100">{event.eventCode}</span>
      </div>

      <div className="space-y-4 p-5">
        <h2 className="text-xl font-bold">{event.name}</h2>

        <div className="space-y-1 text-sm text-slate-500">
          <p>{event.venue}</p>
          <p>{formatDate(event.eventDatetime)}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs text-slate-500">Price per ticket</p>

            <p className="text-2xl font-bold text-indigo-700">{formatPrice(event.ticketPrice)}</p>
          </div>

          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">
            {event.availableSeats} seats available
          </span>
        </div>

        {error && (
          <p role="alert" className="error-message">
            {error}
          </p>
        )}

        {success && (
          <p role="status" className="success-message">
            {success}
          </p>
        )}

        <label>
          Tickets for {event.name}
          <input
            type="number"
            min="1"
            max={event.availableSeats}
            step="1"
            value={tickets}
            disabled={soldOut || !upcoming || loading}
            onChange={(e) => setTickets(e.target.value)}
          />
        </label>

        <div className="flex justify-between text-sm">
          <span>Total</span>

          <strong>{formatPrice(validQuantity ? quantity * event.ticketPrice : 0)}</strong>
        </div>

        <button
          className="btn-primary w-full"
          disabled={soldOut || !upcoming || !validQuantity || loading}
          onClick={book}
        >
          {!upcoming
            ? 'Event ended'
            : soldOut
              ? 'Sold out'
              : loading
                ? 'Booking...'
                : 'Book tickets'}
        </button>
      </div>
    </article>
  );
}
