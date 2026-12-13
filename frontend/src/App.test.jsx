import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

const customer = {
  id: 1,
  name: 'Test Customer',
  email: 'customer@example.com',
  role: 'customer',
};

const admin = {
  ...customer,
  role: 'admin',
};

const event = {
  id: 1,
  eventCode: 'EVT001',
  name: 'Technology Conference',
  venue: 'Chennai',
  category: 'Technology',
  eventDatetime: new Date(Date.now() + 86400000).toISOString(),
  ticketPrice: 50000,
  availableSeats: 10,
};

function mockResponse(body, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

function saveSession(user = customer) {
  localStorage.setItem(
    'event-booking-session',
    JSON.stringify({
      token: 'test-token',
      user,
    }),
  );
}

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

describe('Event Ticket Booking application', () => {
  beforeEach(() => {
    localStorage.clear();

    vi.stubGlobal(
      'fetch',
      vi.fn(() => mockResponse({ events: [event] })),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('redirects unauthenticated visitors to login', async () => {
    renderApp();

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('logs in successfully and displays events', async () => {
    fetch.mockImplementation((url) => {
      if (url.endsWith('/auth/login')) {
        return mockResponse({
          token: 'test-token',
          user: customer,
        });
      }

      return mockResponse({ events: [event] });
    });

    const user = userEvent.setup();

    renderApp('/login');

    await user.type(screen.getByLabelText('Email'), customer.email);

    await user.type(screen.getByLabelText('Password'), 'Password123!');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText(event.name)).toBeInTheDocument();
  });

  it('displays invalid login errors', async () => {
    fetch.mockImplementation(() =>
      mockResponse(
        {
          error: {
            message: 'Invalid credentials',
          },
        },
        401,
      ),
    );

    const user = userEvent.setup();

    renderApp('/login');

    await user.type(screen.getByLabelText('Email'), customer.email);

    await user.type(screen.getByLabelText('Password'), 'WrongPassword');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials');
  });

  it('registers a new customer', async () => {
    fetch.mockImplementation(() => mockResponse({ user: customer }, 201));

    const user = userEvent.setup();

    renderApp('/register');

    await user.type(screen.getByLabelText('Name'), customer.name);

    await user.type(screen.getByLabelText('Email'), customer.email);

    await user.type(screen.getByLabelText('Password'), 'Password123!');

    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('displays available events for authenticated users', async () => {
    saveSession();

    renderApp('/events');

    expect(await screen.findByText(event.name)).toBeInTheDocument();

    expect(screen.getByText('10 seats available')).toBeInTheDocument();
  });

  it('searches events by name', async () => {
    saveSession();

    const user = userEvent.setup();

    renderApp('/events');

    await screen.findByText(event.name);

    await user.type(screen.getByLabelText('Event name'), 'Technology');

    await user.click(screen.getByRole('button', { name: 'Search events' }));

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/events/search?name=Technology'),
        expect.any(Object),
      );
    });
  });

  it('books tickets successfully', async () => {
    saveSession();

    fetch.mockImplementation((url) => {
      if (url.endsWith('/book')) {
        return mockResponse(
          {
            booking: {
              id: 1,
              tickets: 2,
              totalPrice: 100000,
              status: 'confirmed',
            },
          },
          201,
        );
      }

      return mockResponse({ events: [event] });
    });

    const user = userEvent.setup();

    renderApp('/events');

    await screen.findByText(event.name);

    const quantity = screen.getByLabelText('Tickets for Technology Conference');

    await user.clear(quantity);
    await user.type(quantity, '2');

    await user.click(screen.getByRole('button', { name: 'Book tickets' }));

    expect(await screen.findByText('Booking confirmed!')).toBeInTheDocument();
  });

  it('disables booking for sold-out events', async () => {
    saveSession();

    fetch.mockImplementation(() =>
      mockResponse({
        events: [{ ...event, availableSeats: 0 }],
      }),
    );

    renderApp('/events');

    expect(await screen.findByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  it('displays booking history', async () => {
    saveSession();

    fetch.mockImplementation(() =>
      mockResponse({
        bookings: [
          {
            id: 1,
            tickets: 2,
            totalPrice: 100000,
            status: 'confirmed',
            bookedAt: new Date().toISOString(),
            event,
          },
        ],
      }),
    );

    renderApp('/bookings');

    expect(await screen.findByText(event.name)).toBeInTheDocument();

    expect(screen.getByText('confirmed')).toBeInTheDocument();
  });

  it('cancels an eligible booking', async () => {
    saveSession();

    const booking = {
      id: 1,
      tickets: 2,
      totalPrice: 100000,
      status: 'confirmed',
      bookedAt: new Date().toISOString(),
      event,
    };

    let cancelled = false;

    fetch.mockImplementation((url) => {
      if (url.endsWith('/cancel')) {
        cancelled = true;

        return mockResponse({
          booking: { ...booking, status: 'cancelled' },
        });
      }

      return mockResponse({
        bookings: [
          {
            ...booking,
            status: cancelled ? 'cancelled' : 'confirmed',
          },
        ],
      });
    });

    const user = userEvent.setup();

    renderApp('/bookings');

    await user.click(
      await screen.findByRole('button', {
        name: 'Cancel booking',
      }),
    );

    expect(await screen.findByText('cancelled')).toBeInTheDocument();
  });

  it('prevents customers from accessing administrator pages', async () => {
    saveSession();

    renderApp('/admin');

    expect(await screen.findByText(event.name)).toBeInTheDocument();

    expect(
      screen.queryByRole('heading', {
        name: 'Admin dashboard',
      }),
    ).not.toBeInTheDocument();
  });

  it('allows administrators to access event management', async () => {
    saveSession(admin);

    renderApp('/admin');

    expect(
      await screen.findByRole('heading', {
        name: 'Admin dashboard',
      }),
    ).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Create event' })).toBeInTheDocument();
  });

  it('allows users to log out', async () => {
    saveSession();

    const user = userEvent.setup();

    renderApp('/events');

    await user.click(screen.getByRole('button', { name: 'Log out' }));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();

    expect(localStorage.getItem('event-booking-session')).toBeNull();
  });
});
