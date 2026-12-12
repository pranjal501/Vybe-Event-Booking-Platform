import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authApi } from '../src/api/auth';
import { bookingsApi } from '../src/api/bookings';
import { TOKEN_STORAGE_KEY } from '../src/api/client';
import { eventsApi } from '../src/api/events';
import { AuthProvider } from '../src/context/AuthContext';
import { EventDetailsPage } from '../src/pages/EventDetailsPage';
import { MyBookingsPage } from '../src/pages/MyBookingsPage';

vi.mock('../src/api/auth', () => ({
  authApi: {
    register: vi.fn(),
    login: vi.fn(),
    me: vi.fn(),
  },
}));

vi.mock('../src/api/events', () => ({
  eventsApi: {
    list: vi.fn(),
    getById: vi.fn(),
  },
}));

vi.mock('../src/api/bookings', () => ({
  bookingsApi: {
    book: vi.fn(),
    myBookings: vi.fn(),
    cancel: vi.fn(),
  },
}));

const futureIso = new Date(Date.now() + 72 * 3600 * 1000).toISOString();

const mockEvent = {
  id: 'e1',
  eventCode: 'VYBE-MUS-101',
  name: 'Nocturne Spatial Audio Live',
  venue: 'NSCI Dome, Mumbai',
  category: 'Music',
  description: 'Spatial audio residency.',
  eventDateTime: futureIso,
  ticketPrice: '50.00',
  totalSeats: 100,
  availableSeats: 12,
  imageUrl: 'https://example.com/img.jpg',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

function renderAt(route: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[route]}>
          <Routes>
            <Route path="/events/:id" element={<EventDetailsPage />} />
            <Route path="/bookings" element={<MyBookingsPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('Booking & Cancellation UI', () => {
  beforeEach(() => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'valid-token');
    vi.mocked(authApi.me).mockResolvedValue({
      user: {
        id: 'u1',
        name: 'Riya Kapoor',
        email: 'user@vybe.com',
        role: 'USER',
        emailVerified: true,
        createdAt: new Date().toISOString(),
      },
      stats: { totalBookings: 1, totalTicketsBooked: 2, upcomingBookings: 1 },
    });
  });

  it('updates total dynamically and completes ticket booking', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.getById).mockResolvedValue(mockEvent);
    vi.mocked(bookingsApi.book).mockResolvedValue({
      booking: {
        id: 'b1',
        userId: 'u1',
        eventId: 'e1',
        tickets: 2,
        totalPrice: '100.00',
        status: 'CONFIRMED',
        bookedAt: new Date().toISOString(),
        cancelledAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      event: { ...mockEvent, availableSeats: 10 },
    });

    renderAt('/events/e1');

    expect(await screen.findByText('Nocturne Spatial Audio Live')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /increase ticket quantity/i }));

    expect(screen.getAllByText('$100.00').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: /book 2 tickets/i }));

    expect(await screen.findByText(/booking confirmed!/i)).toBeInTheDocument();
    expect(bookingsApi.book).toHaveBeenCalledWith('e1', 2);
  });

  it('disables booking for sold-out events', async () => {
    vi.mocked(eventsApi.getById).mockResolvedValue({ ...mockEvent, availableSeats: 0 });
    renderAt('/events/e1');

    expect(await screen.findByRole('button', { name: /booking unavailable/i })).toBeDisabled();
  });

  it('gates booking when user email is unverified', async () => {
    vi.mocked(authApi.me).mockResolvedValueOnce({
      user: {
        id: 'u1',
        name: 'Unverified User',
        email: 'unverified@vybe.com',
        role: 'USER',
        emailVerified: false,
        createdAt: new Date().toISOString(),
      },
      stats: { totalBookings: 0, totalTicketsBooked: 0, upcomingBookings: 0 },
    });
    vi.mocked(eventsApi.getById).mockResolvedValue(mockEvent);

    renderAt('/events/e1');

    expect(await screen.findByText(/email verification required/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /resend verification email/i })).toBeInTheDocument();
  });

  it('opens confirmation modal and cancels a booking on My Bookings page', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingsApi.myBookings).mockResolvedValue([
      {
        id: 'b1',
        userId: 'u1',
        eventId: 'e1',
        tickets: 2,
        totalPrice: '100.00',
        status: 'CONFIRMED',
        bookedAt: new Date().toISOString(),
        cancelledAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        event: mockEvent,
      },
    ]);
    vi.mocked(bookingsApi.cancel).mockResolvedValue({
      booking: {
        id: 'b1',
        userId: 'u1',
        eventId: 'e1',
        tickets: 2,
        totalPrice: '100.00',
        status: 'CANCELLED',
        bookedAt: new Date().toISOString(),
        cancelledAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      event: mockEvent,
    });

    renderAt('/bookings');

    expect(await screen.findByText('Nocturne Spatial Audio Live')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /cancel booking/i }));

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /confirm cancellation/i }));

    await waitFor(() => {
      expect(bookingsApi.cancel).toHaveBeenCalledWith('b1');
    });
  });
});
