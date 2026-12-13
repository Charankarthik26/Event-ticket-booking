import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { formatDate, formatPrice, isUpcoming } from '../utils/format';

export default function MyBookings() {
  const { token } = useAuth();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pendingId, setPendingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;

    api('/bookings/me', { token })
      .then((data) => {
        if (active) {
          setBookings(data.bookings);
        }
      })
      .catch((error) => {
        if (active) {
          setError(error.message);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [token]);

  async function cancel(id) {
    setPendingId(id);
    setError('');
    setSuccess('');

    try {
      const data = await api(`/bookings/${id}/cancel`, {
        method: 'POST',
        token,
      });

      setBookings((previous) =>
        previous.map((booking) => (booking.id === id ? data.booking : booking)),
      );

      setSuccess('Your booking has been cancelled.');
    } catch (error) {
      setError(error.message);
    } finally {
      setPendingId(null);
    }
  }

  const confirmed = bookings.filter((booking) => booking.status === 'confirmed');

  return (
    <section className="space-y-6">
      <div>
        <p className="eyebrow text-indigo-700">YOUR EXPERIENCES</p>

        <h1 className="mt-2 text-4xl font-bold">My Bookings</h1>

        <p className="mt-2 text-slate-500">View and manage your ticket reservations.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ['Total bookings', bookings.length],
          ['Confirmed', confirmed.length],
          ['Cancelled', bookings.filter((booking) => booking.status === 'cancelled').length],
        ].map(([label, value]) => (
          <div className="panel p-5" key={label}>
            <p className="text-sm text-slate-500">{label}</p>

            <p className="mt-2 text-3xl font-bold">{value}</p>
          </div>
        ))}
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

      {loading && <p role="status">Loading bookings...</p>}

      {!loading && !error && bookings.length === 0 && (
        <div className="empty-state">
          <h2 className="text-xl font-semibold">No bookings yet</h2>

          <p className="my-4 text-slate-500">Discover events and book your first experience.</p>

          <Link className="btn-primary" to="/events">
            Explore events
          </Link>
        </div>
      )}

      {bookings.map((booking) => {
        const canCancel = booking.status === 'confirmed' && isUpcoming(booking.event.eventDatetime);

        return (
          <article
            key={booking.id}
            className="panel flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-500">BOOKING #{booking.id}</p>

              <h2 className="text-xl font-bold">{booking.event.name}</h2>

              <p className="text-sm text-slate-500">{booking.event.venue}</p>

              <p className="text-sm">{formatDate(booking.event.eventDatetime)}</p>

              <p className="text-sm">Booked on {formatDate(booking.bookedAt)}</p>
            </div>

            <div className="space-y-3 sm:text-right">
              <span
                className={booking.status === 'confirmed' ? 'status-confirmed' : 'status-cancelled'}
              >
                {booking.status}
              </span>

              <p className="font-semibold">{booking.tickets} ticket(s)</p>

              <p className="text-2xl font-bold">{formatPrice(booking.totalPrice)}</p>

              {canCancel && (
                <button
                  className="btn-danger"
                  disabled={pendingId !== null}
                  onClick={() => cancel(booking.id)}
                >
                  {pendingId === booking.id ? 'Cancelling...' : 'Cancel booking'}
                </button>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
