import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { adminApi } from '../src/api/admin';
import { authApi } from '../src/api/auth';
import { TOKEN_STORAGE_KEY } from '../src/api/client';
import { eventsApi } from '../src/api/events';
import { AdminRoute } from '../src/components/auth/RouteGuards';
import { AuthProvider } from '../src/context/AuthContext';
import { AdminControlCenterPage } from '../src/pages/AdminControlCenterPage';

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
  },
}));

vi.mock('../src/api/admin', () => ({
  adminApi: {
    getAnalytics: vi.fn(),
  },
}));

function renderControlCenterGuard() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={['/admin/control-center']}>
          <Routes>
            <Route path="/" element={<div>Home Redirected</div>} />
            <Route
              path="/admin/control-center"
              element={
                <AdminRoute>
                  <AdminControlCenterPage />
                </AdminRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('Admin Control Center Access & Overview', () => {
  it('redirects standard USER accounts away from /admin/control-center', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'user-token');
    vi.mocked(authApi.me).mockResolvedValue({
      user: {
        id: 'u1',
        name: 'Normal User',
        email: 'user@vybe.com',
        role: 'USER',
        createdAt: new Date().toISOString(),
      },
      stats: { totalBookings: 0, totalTicketsBooked: 0, upcomingBookings: 0 },
    });

    renderControlCenterGuard();
    expect(await screen.findByText('Home Redirected')).toBeInTheDocument();
  });

  it('renders Control Center sidebar and PostgreSQL overview KPIs for ADMIN users', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'admin-token');
    vi.mocked(authApi.me).mockResolvedValue({
      user: {
        id: 'a1',
        name: 'Admin User',
        email: 'admin@vybe.com',
        role: 'ADMIN',
        createdAt: new Date().toISOString(),
      },
      stats: { totalBookings: 0, totalTicketsBooked: 0, upcomingBookings: 0 },
    });
    vi.mocked(adminApi.getAnalytics).mockResolvedValue({
      range: '30d',
      currency: 'INR',
      overview: {
        totalUsers: 12,
        suspendedUsers: 0,
        totalEvents: 16,
        upcomingEvents: 16,
        completedEvents: 0,
        totalBookings: 4,
        confirmedBookings: 3,
        cancelledBookings: 1,
        totalTicketsSold: 7,
        availableSeats: 2400,
        confirmedRevenue: '125000.00',
        averageBookingValue: '41666.67',
        confirmationRate: 75,
      },
      charts: {
        bookingsOverTime: [],
        revenueOverTime: [],
        userRegistrationsOverTime: [],
        eventCategoryDistribution: [],
        bookingStatusDistribution: [
          { status: 'CONFIRMED', count: 3 },
          { status: 'CANCELLED', count: 1 },
        ],
        mostPopularEvents: [],
        revenueByEvent: [],
      },
    });
    vi.mocked(eventsApi.list).mockResolvedValue({
      events: [],
      pagination: { page: 1, limit: 50, total: 0, totalPages: 1 },
    });

    renderControlCenterGuard();
    expect(await screen.findByText(/VYBE Operations/i)).toBeInTheDocument();
    expect(await screen.findByText('₹1,25,000')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /User Management/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Database Management/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /API Management/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /System Monitoring/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Audit Logs/i })).toBeInTheDocument();
  });
});
