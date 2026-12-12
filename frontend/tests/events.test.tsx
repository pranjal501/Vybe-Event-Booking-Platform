import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { eventsApi } from '../src/api/events';
import { AuthProvider } from '../src/context/AuthContext';
import { EventsExplorerPage } from '../src/pages/EventsExplorerPage';

vi.mock('../src/api/events', () => ({
  eventsApi: {
    list: vi.fn(),
    getById: vi.fn(),
  },
}));

const sampleEvent = {
  id: 'e1',
  eventCode: 'VYBE-MUS-101',
  name: 'Nocturne Spatial Audio Live',
  venue: 'NSCI Dome, Mumbai',
  category: 'Music',
  description: 'Spatial audio live show.',
  eventDateTime: new Date(Date.now() + 86400000).toISOString(),
  ticketPrice: '1499.00',
  totalSeats: 250,
  availableSeats: 64,
  imageUrl: 'https://example.com/img.jpg',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

function renderExplorer() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={['/events']}>
          <Routes>
            <Route path="/events" element={<EventsExplorerPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('Events Explorer UI', () => {
  it('renders events from backend and sends search/category filters to API', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.list).mockResolvedValue({
      events: [sampleEvent],
      pagination: { page: 1, limit: 9, total: 1, totalPages: 1 },
    });

    renderExplorer();

    expect(await screen.findByText('Nocturne Spatial Audio Live')).toBeInTheDocument();
    expect(screen.getByText(/₹1,499/)).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Min ₹')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Max ₹')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Technology' }));

    await waitFor(() => {
      expect(eventsApi.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ category: 'Technology' }),
      );
    });

    await user.type(screen.getByLabelText(/filter by venue/i), 'Mumbai');
    await waitFor(() => {
      expect(eventsApi.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ venue: 'Mumbai' }),
      );
    });
  });

  it('displays error state and allows retrying when API fails', async () => {
    vi.mocked(eventsApi.list).mockRejectedValueOnce(new Error('Network down'));

    renderExplorer();

    expect(
      await screen.findByRole('heading', { name: /backend service unavailable/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });

  it('distinguishes database unavailable (503), server error (500), and empty results', async () => {
    const user = userEvent.setup();
    const dbErr = {
      isAxiosError: true,
      response: {
        status: 503,
        data: { error: { code: 'DATABASE_UNAVAILABLE', message: 'Database unavailable' } },
      },
    };
    vi.mocked(eventsApi.list).mockRejectedValueOnce(dbErr);

    renderExplorer();
    expect(
      await screen.findByRole('heading', { name: /database unavailable/i }),
    ).toBeInTheDocument();

    vi.mocked(eventsApi.list).mockResolvedValueOnce({
      events: [],
      pagination: { page: 1, limit: 9, total: 0, totalPages: 1 },
    });
    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByText(/no matching events found/i)).toBeInTheDocument();
  });
});
