import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authApi } from '../src/api/auth';
import { AuthProvider } from '../src/context/AuthContext';
import { VerifyEmailPage } from '../src/pages/VerifyEmailPage';

vi.mock('../src/api/auth', () => ({
  authApi: {
    register: vi.fn(),
    login: vi.fn(),
    me: vi.fn(),
    verifyEmail: vi.fn(),
    resendVerification: vi.fn(),
  },
}));

function renderVerify(url: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[url]}>
          <Routes>
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/login" element={<div>Login Page</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('Verify Email Page UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows verified confirmation screen on valid token', async () => {
    vi.mocked(authApi.verifyEmail).mockResolvedValueOnce({
      alreadyVerified: false,
      user: {
        id: 'u1',
        name: 'Meera',
        email: 'meera@vybe.test',
        role: 'USER',
        emailVerified: true,
        createdAt: new Date().toISOString(),
      },
    });

    renderVerify('/verify-email?token=validtoken1234567890');

    expect(await screen.findByText(/email verified successfully/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(authApi.verifyEmail).toHaveBeenCalledWith('validtoken1234567890');
    });
  });

  it('shows expired notice and resend form when verification link is expired', async () => {
    vi.mocked(authApi.verifyEmail).mockRejectedValueOnce(
      new Error('This verification link has expired. Please request a new one.'),
    );

    renderVerify('/verify-email?token=expiredtoken1234567890');

    expect(await screen.findByText(/verification link expired/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /resend link/i })).toBeInTheDocument();
  });

  it('shows invalid verification link when token query param is missing', async () => {
    renderVerify('/verify-email');

    expect(await screen.findByText(/invalid verification link/i)).toBeInTheDocument();
    expect(authApi.verifyEmail).not.toHaveBeenCalled();
  });
});
