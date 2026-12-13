import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { toPaise } from '../utils/format';
import EventCard from '../components/EventCard';

const emptyFilters = {
  name: '',
  venue: '',
  category: '',
  minPrice: '',
  maxPrice: '',
  fromDate: '',
  toDate: '',
};

export default function Events() {
  const { token } = useAuth();

  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(emptyFilters);
  const [activeQuery, setActiveQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadEvents = useCallback(
    async (query = '') => {
      setLoading(true);
      setError('');

      try {
        const path = query ? `/events/search?${query}` : '/events';

        const data = await api(path, { token });

        setEvents(data.events);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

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
    setFilters({
      ...filters,
      [event.target.name]: event.target.value,
    });
  }

  async function search(event) {
    event.preventDefault();

    try {
      const params = new URLSearchParams();

      for (const [key, value] of Object.entries(filters)) {
        if (!value.trim()) continue;

        if (key === 'minPrice' || key === 'maxPrice') {
          params.set(key, String(toPaise(value)));
        } else if (key === 'fromDate') {
          params.set(key, new Date(`${value}T00:00:00`).toISOString());
        } else if (key === 'toDate') {
          params.set(key, new Date(`${value}T23:59:59.999`).toISOString());
        } else {
          params.set(key, value.trim());
        }
      }

      const query = params.toString();

      setActiveQuery(query);
      await loadEvents(query);
    } catch (error) {
      setError(error.message);
    }
  }

  function reset() {
    setFilters(emptyFilters);
    setActiveQuery('');
    loadEvents();
  }

  return (
    <section className="space-y-7">
      <div className="hero">
        <p className="eyebrow">EXPLORE UPCOMING EXPERIENCES</p>

        <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">Discover your next event.</h1>

        <p className="mt-4 max-w-xl text-indigo-100">
          Explore conferences, music festivals, workshops and more. Your next experience is a ticket
          away.
        </p>
      </div>

      <form className="panel p-5" onSubmit={search}>
        <h2 className="mb-4 text-lg font-bold">Find events</h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['name', 'Event name', 'text'],
            ['venue', 'Venue', 'text'],
            ['category', 'Category', 'text'],
            ['minPrice', 'Minimum price (₹)', 'number'],
            ['maxPrice', 'Maximum price (₹)', 'number'],
            ['fromDate', 'From date', 'date'],
            ['toDate', 'To date', 'date'],
          ].map(([name, label, type]) => (
            <label key={name}>
              {label}
              <input
                name={name}
                type={type}
                value={filters[name]}
                onChange={update}
                {...(type === 'number' ? { min: 0, step: '0.01' } : {})}
              />
            </label>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button className="btn-primary" disabled={loading}>
            Search events
          </button>

          <button type="button" className="btn-secondary" onClick={reset} disabled={loading}>
            Clear filters
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Upcoming events</h2>

        <span className="text-sm text-slate-500">{events.length} events</span>
      </div>

      {loading && (
        <p role="status" className="text-slate-500">
          Loading events...
        </p>
      )}

      {!loading && !error && events.length === 0 && (
        <div className="empty-state">
          <h3 className="text-lg font-semibold">No events found</h3>

          <p className="mt-2 text-slate-500">Try adjusting your search filters.</p>
        </div>
      )}

      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {events.map((event) => (
          <EventCard key={event.id} event={event} onBooked={() => loadEvents(activeQuery)} />
        ))}
      </div>
    </section>
  );
}
