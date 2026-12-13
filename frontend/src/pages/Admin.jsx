import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { formatDate, formatPrice, toLocalDateTime, toPaise } from '../utils/format';

const emptyForm = {
  eventCode: '',
  name: '',
  venue: '',
  category: '',
  eventDatetime: '',
  ticketPrice: '',
  availableSeats: '',
};

export default function Admin() {
  const { token } = useAuth();

  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [seatAmounts, setSeatAmounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadEvents = useCallback(async () => {
    setLoading(true);

    try {
      const data = await api('/events', { token });

      setEvents(data.events);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    let active = true;

    api('/events', { token })
      .then((data) => {
        if (active) {
          setEvents(data.events);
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

  function update(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function edit(event) {
    setEditingId(event.id);

    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      eventDatetime: toLocalDateTime(event.eventDatetime),
      ticketPrice: String(event.ticketPrice / 100),
      availableSeats: String(event.availableSeats),
    });

    setError('');
    setSuccess('');

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function perform(operation, message) {
    setBusy(true);
    setError('');
    setSuccess('');

    try {
      await operation();

      setSuccess(message);

      await loadEvents();

      return true;
    } catch (error) {
      setError(error.message);

      return false;
    } finally {
      setBusy(false);
    }
  }

  async function save(event) {
    event.preventDefault();

    const saved = await perform(
      async () => {
        const body = {
          eventCode: form.eventCode,
          name: form.name,
          venue: form.venue,
          category: form.category,
          eventDatetime: new Date(form.eventDatetime).toISOString(),
          ticketPrice: toPaise(form.ticketPrice),
        };

        if (editingId === null) {
          body.availableSeats = Number(form.availableSeats);
        }

        await api(editingId === null ? '/events' : `/events/${editingId}`, {
          method: editingId === null ? 'POST' : 'PUT',
          token,
          body,
        });
      },
      editingId === null ? 'Event created successfully.' : 'Event updated successfully.',
    );

    if (saved) resetForm();
  }

  async function remove(id) {
    if (!window.confirm('Delete this event?')) return;

    await perform(
      () =>
        api(`/events/${id}`, {
          method: 'DELETE',
          token,
        }),
      'Event deleted successfully.',
    );

    if (editingId === id) resetForm();
  }

  async function addSeats(id) {
    const seats = Number(seatAmounts[id]);

    if (!Number.isSafeInteger(seats) || seats <= 0) {
      setError('Enter a positive whole number of seats.');
      return;
    }

    const saved = await perform(
      () =>
        api(`/events/${id}/add-seats`, {
          method: 'POST',
          token,
          body: { seats },
        }),
      'Seats added successfully.',
    );

    if (saved) {
      setSeatAmounts((previous) => ({
        ...previous,
        [id]: '',
      }));
    }
  }

  return (
    <section className="space-y-7">
      <div>
        <p className="eyebrow text-indigo-700">EVENT MANAGEMENT</p>

        <h1 className="mt-2 text-4xl font-bold">Admin dashboard</h1>

        <p className="mt-2 text-slate-500">Create events and manage ticket inventory.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="panel p-5">
          <p className="text-sm text-slate-500">Upcoming events</p>

          <p className="mt-2 text-3xl font-bold">{events.length}</p>
        </div>

        <div className="panel p-5">
          <p className="text-sm text-slate-500">Available seats</p>

          <p className="mt-2 text-3xl font-bold">
            {events.reduce((sum, event) => sum + event.availableSeats, 0)}
          </p>
        </div>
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

      <form className="panel p-6" onSubmit={save}>
        <h2 className="mb-5 text-xl font-bold">
          {editingId === null ? 'New event' : 'Edit event'}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['eventCode', 'Event code', 'text'],
            ['name', 'Event name', 'text'],
            ['venue', 'Venue', 'text'],
            ['category', 'Category', 'text'],
            ['eventDatetime', 'Event date and time', 'datetime-local'],
            ['ticketPrice', 'Ticket price (₹)', 'number'],
            ['availableSeats', 'Available seats', 'number'],
          ]
            .filter(([name]) => name !== 'availableSeats' || editingId === null)
            .map(([name, label, type]) => (
              <label key={name}>
                {label}

                <input
                  name={name}
                  type={type}
                  value={form[name]}
                  onChange={update}
                  required
                  {...(type === 'number'
                    ? {
                        min: 0,
                        step: name === 'ticketPrice' ? '0.01' : '1',
                      }
                    : {})}
                />
              </label>
            ))}
        </div>

        <div className="mt-5 flex gap-3">
          <button className="btn-primary" disabled={busy}>
            {editingId === null ? 'Create event' : 'Save changes'}
          </button>

          {editingId !== null && (
            <button type="button" className="btn-secondary" onClick={resetForm} disabled={busy}>
              Cancel editing
            </button>
          )}
        </div>
      </form>

      <h2 className="text-2xl font-bold">Manage events</h2>

      {loading && <p role="status">Loading events...</p>}

      {!loading && !error && events.length === 0 && (
        <div className="empty-state">Create your first event to get started.</div>
      )}

      <div className="space-y-4">
        {events.map((event) => (
          <article className="panel p-5" key={event.id}>
            <div className="flex flex-col justify-between gap-4 lg:flex-row">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-indigo-700">
                  {event.eventCode} · {event.category}
                </p>

                <h3 className="text-xl font-bold">{event.name}</h3>

                <p className="text-sm text-slate-500">
                  {event.venue} · {formatDate(event.eventDatetime)}
                </p>

                <p className="font-medium">
                  {formatPrice(event.ticketPrice)} · {event.availableSeats} seats available
                </p>
              </div>

              <div className="flex flex-wrap items-start gap-2">
                <button className="btn-secondary" disabled={busy} onClick={() => edit(event)}>
                  Edit
                </button>

                <button className="btn-danger" disabled={busy} onClick={() => remove(event.id)}>
                  Delete
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4">
              <label className="max-w-48">
                Seats to add
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={seatAmounts[event.id] || ''}
                  onChange={(e) =>
                    setSeatAmounts((previous) => ({
                      ...previous,
                      [event.id]: e.target.value,
                    }))
                  }
                />
              </label>

              <button className="btn-primary" disabled={busy} onClick={() => addSeats(event.id)}>
                Add seats
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
