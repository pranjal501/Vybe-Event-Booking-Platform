import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { bookingsApi } from '../api/bookings';
import { classifyApiError, getApiErrorMessage } from '../api/client';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState, Skeleton } from '../components/ui/Feedback';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { Booking } from '../types';
import {
  formatCurrency,
  formatDateTimeFull,
  formatEventDate,
  isEventStarted,
} from '../utils/format';

export function MyBookingsPage() {
  const { refreshProfile } = useAuth();
  const queryClient = useQueryClient();
  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);

  const {
    data: bookings,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['bookings', 'me'],
    queryFn: () => bookingsApi.myBookings(),
  });

  const errorInfo = isError ? classifyApiError(error) : null;

  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) => bookingsApi.cancel(bookingId),
    onSuccess: async () => {
      toast.success('Booking cancelled and seats restored');
      setBookingToCancel(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['events'] }),
        queryClient.invalidateQueries({ queryKey: ['event'] }),
        refreshProfile(),
      ]);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Failed to cancel booking'));
    },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 pb-20">
      <div className="flex flex-col gap-3 border-b border-white/[0.09] pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#D6FF62]">
            Your Passes
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-[#F5F5F2]">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-[#A4A6AE]">
            Review your reservations, booking references, and cancellation eligibility.
          </p>
        </div>
        <Link to="/events">
          <Button variant="secondary" size="sm">
            Discover More Events
          </Button>
        </Link>
      </div>

      <div className="mt-8 space-y-4">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-36 w-full rounded-2xl" />
          ))
        ) : isError && errorInfo ? (
          <EmptyState
            icon={<XCircle className="h-6 w-6" />}
            title={errorInfo.title}
            description={errorInfo.message}
            action={
              <Button variant="secondary" onClick={() => refetch()}>
                Retry
              </Button>
            }
          />
        ) : !bookings || bookings.length === 0 ? (
          <EmptyState
            icon={<Ticket className="h-6 w-6" />}
            title="No bookings yet"
            description="Once you reserve seats for an experience, your passes and confirmation details will appear here."
            action={
              <Link to="/events">
                <Button variant="primary">Explore Upcoming Events</Button>
              </Link>
            }
          />
        ) : (
          bookings.map((booking) => {
            const event = booking.event;
            const started = event ? isEventStarted(event.eventDateTime) : true;
            const canCancel = booking.status === 'CONFIRMED' && !started;

            return (
              <article
                key={booking.id}
                className="rounded-2xl bg-[#20232B] vybe-border p-5 sm:p-6 transition-colors hover:border-white/20"
              >
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Badge tone={booking.status === 'CONFIRMED' ? 'lime' : 'danger'}>
                        {booking.status}
                      </Badge>
                      <span className="font-mono text-xs text-[#A4A6AE]">
                        ID: {booking.id}
                      </span>
                    </div>

                    {event ? (
                      <Link to={`/events/${event.id}`}>
                        <h2 className="font-display text-xl font-bold text-[#F5F5F2] hover:text-[#D6FF62] transition-colors">
                          {event.name}
                        </h2>
                      </Link>
                    ) : (
                      <h2 className="font-display text-xl font-bold text-[#F5F5F2]">Event</h2>
                    )}

                    {event && (
                      <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-[#A4A6AE]">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-4 w-4 text-[#B9A5FF]" />
                          {formatDateTimeFull(event.eventDateTime)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-[#B9A5FF]" />
                          {event.venue}
                        </span>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-x-6 gap-y-1 pt-1 text-xs text-[#A4A6AE]">
                      <span>
                        Booked on{' '}
                        <span className="text-[#F5F5F2]">{formatEventDate(booking.bookedAt)}</span>
                      </span>
                      {booking.cancelledAt && (
                        <span>
                          Cancelled on{' '}
                          <span className="text-red-300">
                            {formatEventDate(booking.cancelledAt)}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-row items-center justify-between gap-4 border-t border-white/[0.08] pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                    <div className="sm:text-right">
                      <p className="text-xs text-[#A4A6AE]">
                        {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                      </p>
                      <p className="font-mono text-xl font-bold text-[#F5F5F2] tabular-nums">
                        {formatCurrency(booking.totalPrice)}
                      </p>
                    </div>

                    {canCancel && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setBookingToCancel(booking)}
                      >
                        Cancel Booking
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Cancellation Confirmation Modal */}
      <Modal
        open={Boolean(bookingToCancel)}
        onClose={() => {
          if (!cancelMutation.isPending) setBookingToCancel(null);
        }}
        title="Cancel this booking?"
        description="Your reserved seats will be released back to the event inventory immediately."
      >
        {bookingToCancel && (
          <div className="space-y-5">
            <div className="rounded-xl bg-[#181A20] vybe-border p-4 text-sm space-y-1.5">
              <p className="font-semibold text-[#F5F5F2]">
                {bookingToCancel.event?.name ?? 'Selected Event'}
              </p>
              <p className="text-xs text-[#A4A6AE]">
                {bookingToCancel.tickets} ticket(s) ·{' '}
                <span className="font-mono text-[#F5F5F2]">
                  {formatCurrency(bookingToCancel.totalPrice)}
                </span>
              </p>
            </div>

            <div className="flex items-center justify-end gap-3">
              <Button
                variant="secondary"
                disabled={cancelMutation.isPending}
                onClick={() => setBookingToCancel(null)}
              >
                Keep Booking
              </Button>
              <Button
                variant="danger"
                loading={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate(bookingToCancel.id)}
              >
                Confirm Cancellation
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
