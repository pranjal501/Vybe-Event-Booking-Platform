import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Hash,
  Lock,
  MapPin,
  Minus,
  Plus,
  Ticket,
  Users,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { bookingsApi } from '../api/bookings';
import { authApi } from '../api/auth';
import { classifyApiError, getApiErrorMessage } from '../api/client';
import { eventsApi } from '../api/events';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState, Skeleton } from '../components/ui/Feedback';
import { useAuth } from '../context/AuthContext';
import { Booking } from '../types';
import {
  formatCurrency,
  formatDateTimeFull,
  isEventStarted,
  multiplyPrice,
} from '../utils/format';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user, isAuthenticated, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [tickets, setTickets] = useState(1);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [resendingVerify, setResendingVerify] = useState(false);

  const {
    data: event,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['event', id],
    queryFn: () => eventsApi.getById(id!),
    enabled: Boolean(id),
  });

  const bookMutation = useMutation({
    mutationFn: (qty: number) => bookingsApi.book(id!, qty),
    onSuccess: async (result) => {
      setConfirmedBooking(result.booking);
      setTickets(1);
      toast.success(`Booked ${result.booking.tickets} ticket(s) for ${event?.name}`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['event', id] }),
        queryClient.invalidateQueries({ queryKey: ['events'] }),
        queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] }),
        refreshProfile(),
      ]);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Could not complete booking'));
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-[420px] w-full rounded-3xl" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <Skeleton className="h-64 lg:col-span-2" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (isError || !event) {
    const errorInfo = isError ? classifyApiError(error) : null;
    const isNotFound = errorInfo?.status === 404 || !isError;
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<AlertCircle className="h-6 w-6" />}
          title={isNotFound ? 'Event not found' : errorInfo!.title}
          description={
            isNotFound
              ? 'This experience may have been removed or the link is invalid.'
              : errorInfo!.message
          }
          action={
            <div className="flex flex-wrap justify-center gap-3">
              {!isNotFound && (
                <Button variant="primary" onClick={() => refetch()}>
                  Retry
                </Button>
              )}
              <Link to="/events">
                <Button variant={isNotFound ? 'primary' : 'secondary'}>Browse Events</Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const started = isEventStarted(event.eventDateTime);
  const soldOut = event.availableSeats === 0;
  const bookingDisabled = started || soldOut;
  const maxBookable = Math.min(event.availableSeats, 20);
  const safeTickets = Math.min(Math.max(1, tickets), Math.max(1, maxBookable));
  const totalEstimate = multiplyPrice(event.ticketPrice, safeTickets);

  const handleBookClick = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    bookMutation.mutate(safeTickets);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 pb-20">
      <Link
        to="/events"
        className="inline-flex items-center gap-2 text-sm text-[#A4A6AE] hover:text-[#F5F5F2] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Events
      </Link>

      {/* Hero Cover */}
      <div className="mt-6 relative overflow-hidden rounded-3xl bg-[#181A20] vybe-border shadow-elevated">
        <div className="aspect-[16/9] max-h-[460px] w-full overflow-hidden">
          <img
            src={event.imageUrl}
            alt={event.name}
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#101114] via-[#101114]/35 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge tone="lavender">{event.category}</Badge>
            <Badge tone="default" className="font-mono">
              <Hash className="h-3 w-3 text-[#A4A6AE]" />
              {event.eventCode}
            </Badge>
            {started ? (
              <Badge tone="neutral">Event Started / Ended</Badge>
            ) : soldOut ? (
              <Badge tone="danger">Sold Out</Badge>
            ) : (
              <Badge tone="lime">{event.availableSeats} seats available</Badge>
            )}
          </div>
          <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight text-[#F5F5F2] sm:text-4xl lg:text-5xl">
            {event.name}
          </h1>
        </div>
      </div>

      {/* Main Content + Booking Panel */}
      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A4A6AE]">
                <Calendar className="h-4 w-4 text-[#D6FF62]" />
                Date & Time
              </div>
              <p className="mt-2 text-sm font-medium text-[#F5F5F2]">
                {formatDateTimeFull(event.eventDateTime)}
              </p>
            </div>

            <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A4A6AE]">
                <MapPin className="h-4 w-4 text-[#B9A5FF]" />
                Venue
              </div>
              <p className="mt-2 text-sm font-medium text-[#F5F5F2]">{event.venue}</p>
            </div>
          </div>

          <section className="rounded-2xl bg-[#181A20] vybe-border p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-[#F5F5F2]">About this event</h2>
            <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-[#A4A6AE]">
              {event.description}
            </p>
          </section>
        </div>

        {/* Sticky Booking Panel */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl bg-[#20232B] vybe-border p-6 sm:p-7 shadow-elevated space-y-6">
            <div className="flex items-baseline justify-between border-b border-white/[0.09] pb-5">
              <div>
                <span className="text-xs uppercase tracking-wider text-[#A4A6AE]">
                  Ticket Price
                </span>
                <p className="mt-1 font-mono text-3xl font-bold text-[#F5F5F2] tabular-nums">
                  {formatCurrency(event.ticketPrice)}
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs uppercase tracking-wider text-[#A4A6AE]">
                  Availability
                </span>
                <p className="mt-1 flex items-center justify-end gap-1.5 font-mono text-sm font-semibold text-[#D6FF62] tabular-nums">
                  <Users className="h-4 w-4" />
                  {event.availableSeats} / {event.totalSeats}
                </p>
              </div>
            </div>

            {confirmedBooking && (
              <div className="rounded-2xl bg-[#D6FF62]/10 border border-[#D6FF62]/30 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#D6FF62]">
                  <CheckCircle2 className="h-4 w-4" />
                  Booking Confirmed!
                </div>
                <p className="text-xs text-[#F5F5F2]/90">
                  Reference:{' '}
                  <span className="font-mono">{confirmedBooking.id}</span>
                </p>
                <p className="text-xs text-[#A4A6AE]">
                  {confirmedBooking.tickets} ticket(s) · Total paid{' '}
                  <span className="font-mono text-[#F5F5F2]">
                    {formatCurrency(confirmedBooking.totalPrice)}
                  </span>
                </p>
                <Link to="/bookings" className="inline-block pt-1">
                  <Button variant="primary" size="sm">
                    View My Bookings
                  </Button>
                </Link>
              </div>
            )}

            {bookingDisabled ? (
              <div className="rounded-2xl bg-[#181A20] vybe-border p-5 text-center space-y-2">
                <p className="font-display text-base font-bold text-[#F5F5F2]">
                  {started ? 'This event has already started' : 'Sold Out'}
                </p>
                <p className="text-xs text-[#A4A6AE]">
                  {started
                    ? 'Ticket sales close once an event begins.'
                    : 'All available seats have been reserved. Check back for cancellations.'}
                </p>
                <Button variant="secondary" disabled className="mt-3 w-full">
                  Booking Unavailable
                </Button>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  <label
                    htmlFor="ticket-quantity"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#A4A6AE]"
                  >
                    Select Tickets
                  </label>
                  <div className="flex items-center justify-between rounded-2xl bg-[#181A20] vybe-border p-2">
                    <button
                      type="button"
                      onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                      disabled={safeTickets <= 1}
                      aria-label="Decrease ticket quantity"
                      className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#20232B] text-[#F5F5F2] hover:bg-white/10 disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" />
                    </button>

                    <input
                      id="ticket-quantity"
                      type="number"
                      min={1}
                      max={maxBookable}
                      value={safeTickets}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (!Number.isNaN(val)) {
                          setTickets(Math.min(Math.max(1, val), maxBookable));
                        }
                      }}
                      className="w-16 bg-transparent text-center font-mono text-lg font-bold text-[#F5F5F2] focus:outline-none tabular-nums"
                    />

                    <button
                      type="button"
                      onClick={() => setTickets((prev) => Math.min(maxBookable, prev + 1))}
                      disabled={safeTickets >= maxBookable}
                      aria-label="Increase ticket quantity"
                      className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#20232B] text-[#F5F5F2] hover:bg-white/10 disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 rounded-2xl bg-[#181A20] vybe-border p-4 text-sm">
                  <div className="flex justify-between text-[#A4A6AE]">
                    <span>
                      {safeTickets} × {formatCurrency(event.ticketPrice)}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(totalEstimate)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-white/[0.08] pt-2.5 font-semibold text-[#F5F5F2]">
                    <span>Total</span>
                    <span className="font-mono text-lg text-[#D6FF62] tabular-nums">
                      {formatCurrency(totalEstimate)}
                    </span>
                  </div>
                </div>

                {!isAuthenticated ? (
                  <div className="space-y-3">
                    <Button
                      variant="primary"
                      size="lg"
                      className="w-full"
                      onClick={handleBookClick}
                    >
                      <Lock className="h-4 w-4" />
                      Sign in to Book Tickets
                    </Button>
                    <p className="text-center text-xs text-[#A4A6AE]">
                      You must be signed in to complete a seat reservation.
                    </p>
                  </div>
                ) : user && !user.emailVerified ? (
                  <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 space-y-3">
                    <p className="text-xs font-semibold text-amber-200">
                      Email Verification Required
                    </p>
                    <p className="text-xs text-[#A4A6AE]">
                      Verify <span className="text-[#F5F5F2]">{user.email}</span> before reserving
                      seats.
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={resendingVerify}
                      onClick={async () => {
                        setResendingVerify(true);
                        try {
                          const res = await authApi.resendVerification(user.email);
                          toast.success(res.message);
                        } catch (error) {
                          toast.error(getApiErrorMessage(error));
                        } finally {
                          setResendingVerify(false);
                        }
                      }}
                      className="w-full"
                    >
                      Resend Verification Email
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full"
                    loading={bookMutation.isPending}
                    onClick={handleBookClick}
                  >
                    <Ticket className="h-4 w-4" />
                    Book {safeTickets} Ticket{safeTickets > 1 ? 's' : ''}
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
