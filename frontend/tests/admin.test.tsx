import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { authApi } from '../src/api/auth';
import { bookingsApi } from '../src/api/bookings';
import { TOKEN_STORAGE_KEY } from '../src/api/client';
import { eventsApi } from '../src/api/events';
import { AdminRoute } from '../src/components/auth/RouteGuards';
import { AuthProvider } from '../src/context/AuthContext';
import { AdminDashboardPage } from '../src/pages/AdminDashboardPage';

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

vi.mock('../src/api/bookings', () => ({
  bookingsApi: {
    getAdminDashboard: vi.fn(),
    listAllAdmin: vi.fn(),
  },
}));

function renderAdminGuard() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/" element={<div>Home Redirected</div>} />
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminDashboardPage />
                </AdminRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('Admin-only UI Access & Dashboard', () => {
  it('redirects standard USER accounts away from /admin', async () => {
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

    renderAdminGuard();
    expect(await screen.findByText('Home Redirected')).toBeInTheDocument();
  });

  it('renders admin KPIs and event management console for ADMIN users', async () => {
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
    vi.mocked(bookingsApi.getAdminDashboard).mockResolvedValue({
      totalEvents: 16,
      upcomingEvents: 16,
      totalBookings: 4,
      confirmedBookings: 3,
      confirmedTickets: 7,
      cancelledBookings: 1,
      confirmedRevenue: '645.00',
    });
    vi.mocked(eventsApi.list).mockResolvedValue({
      events: [],
      pagination: { page: 1, limit: 50, total: 0, totalPages: 1 },
    });
    vi.mocked(bookingsApi.listAllAdmin).mockResolvedValue({
      bookings: [],
      pagination: { page: 1, limit: 50, total: 0, totalPages: 1 },
    });

    renderAdminGuard();
    expect(await screen.findByText(/VYBE Operations & Inventory/i)).toBeInTheDocument();
    expect(await screen.findByText('$645.00')).toBeInTheDocument();
  });
});
