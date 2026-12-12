import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { authApi } from '../src/api/auth';
import { AuthProvider } from '../src/context/AuthContext';
import { LoginPage } from '../src/pages/LoginPage';
import { RegisterPage } from '../src/pages/RegisterPage';

vi.mock('../src/api/auth', () => ({
  authApi: {
    register: vi.fn(),
    login: vi.fn(),
    me: vi.fn(),
  },
}));

function renderWithProviders(initialRoute: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialRoute]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/events" element={<div>Events Page</div>} />
            <Route path="/admin" element={<div>Admin Page</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('Authentication UI', () => {
  it('validates registration fields and blocks weak passwords / mismatched confirmation', async () => {
    const user = userEvent.setup();
    renderWithProviders('/register');

    await user.type(screen.getByLabelText(/full name/i), 'A');
    await user.type(screen.getByLabelText(/email address/i), 'bad-email');
    await user.type(screen.getByLabelText(/^password$/i), 'weak');
    await user.type(screen.getByLabelText(/^confirm password$/i), 'different');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/full name must be at least 2 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  it('logs in user, toggles password visibility, and surfaces API error on failure', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.login).mockRejectedValueOnce(new Error('Invalid email or password'));

    renderWithProviders('/login');

    const passwordInput = screen.getByLabelText(/^password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.type(screen.getByLabelText(/email address/i), 'user@vybe.com');
    await user.type(passwordInput, 'WrongPass123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid email or password/i);

    vi.mocked(authApi.login).mockResolvedValueOnce({
      token: 'jwt-token-123',
      user: {
        id: 'u1',
        name: 'Riya Kapoor',
        email: 'user@vybe.com',
        role: 'USER',
        emailVerified: true,
        createdAt: new Date().toISOString(),
      },
    });
    vi.mocked(authApi.me).mockResolvedValueOnce({
      user: {
        id: 'u1',
        name: 'Riya Kapoor',
        email: 'user@vybe.com',
        role: 'USER',
        emailVerified: true,
        createdAt: new Date().toISOString(),
      },
      stats: { totalBookings: 0, totalTicketsBooked: 0, upcomingBookings: 0 },
    });

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Events Page')).toBeInTheDocument();
    });
  });

  it('shows email verification notice after successful registration', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.register).mockResolvedValueOnce({
      token: 'reg-jwt',
      user: {
        id: 'u2',
        name: 'Ananya Sharma',
        email: 'ananya@vybe.test',
        role: 'USER',
        emailVerified: false,
        createdAt: new Date().toISOString(),
      },
      emailVerification: {
        required: true,
        emailDelivered: false,
        provider: 'unconfigured',
        error: 'SMTP is not configured.',
      },
    });

    renderWithProviders('/register');

    await user.type(screen.getByLabelText(/full name/i), 'Ananya Sharma');
    await user.type(screen.getByLabelText(/email address/i), 'ananya@vybe.test');
    await user.type(screen.getByLabelText(/^password$/i), 'VybePass123!');
    await user.type(screen.getByLabelText(/^confirm password$/i), 'VybePass123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(
      await screen.findByText(/verify your email to unlock your vybe account/i),
    ).toBeInTheDocument();
    expect(screen.getByText('ananya@vybe.test')).toBeInTheDocument();
  });
});
