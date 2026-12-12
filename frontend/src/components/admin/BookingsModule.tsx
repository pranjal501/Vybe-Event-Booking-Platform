import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, Search, Ticket } from 'lucide-react';
import { bookingsApi } from '../../api/bookings';
import { Booking, VybeEvent } from '../../types';
import { formatCurrency, formatDateTimeFull, formatEventDate } from '../../utils/format';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { EmptyState, Skeleton } from '../ui/Feedback';
import { Modal } from '../ui/Modal';

export function BookingsModule({ events }: { events: VybeEvent[] }) {
  const [bookingId, setBookingId] = useState('');
  const [customer, setCustomer] = useState('');
  const [eventId, setEventId] = useState('');
  const [status, setStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: [
      'admin',
      'bookings',
      bookingId,
      customer,
      eventId,
      status,
      startDate,
      endDate,
      page,
    ],
    queryFn: () =>
      bookingsApi.listAllAdmin({
        bookingId: bookingId.trim() || undefined,
        customer: customer.trim() || undefined,
        eventId: eventId || undefined,
        status: status || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        page,
        limit: 20,
      }),
  });

  const bookings = data?.bookings ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A4A6AE]" />
          <input
            type="text"
            value={bookingId}
            onChange={(e) => {
              setBookingId(e.target.value);
              setPage(1);
            }}
            placeholder="Booking ID..."
            aria-label="Search by booking ID"
            className="h-10 w-full rounded-xl bg-[#181A20] vybe-border pl-9 pr-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
          />
        </div>

        <input
          type="text"
          value={customer}
          onChange={(e) => {
            setCustomer(e.target.value);
            setPage(1);
          }}
          placeholder="Customer name/email..."
          aria-label="Search by customer"
          className="h-10 rounded-xl bg-[#181A20] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
        />

        <select
          value={eventId}
          onChange={(e) => {
            setEventId(e.target.value);
            setPage(1);
          }}
          aria-label="Filter bookings by event"
          className="h-10 rounded-xl bg-[#181A20] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
        >
          <option value="">All Events</option>
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter bookings by status"
          className="h-10 rounded-xl bg-[#181A20] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>

        <input
          type="date"
          value={startDate}
          onChange={(e) => {
            setStartDate(e.target.value);
            setPage(1);
          }}
          aria-label="Booking start date"
          className="h-10 rounded-xl bg-[#181A20] vybe-border px-3 text-xs text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
        />

        <input
          type="date"
          value={endDate}
          onChange={(e) => {
            setEndDate(e.target.value);
            setPage(1);
          }}
          aria-label="Booking end date"
          className="h-10 rounded-xl bg-[#181A20] vybe-border px-3 text-xs text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
        />
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full rounded-2xl" />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6" />}
          title="No bookings found"
          description="No reservations match your active booking filters."
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl bg-[#181A20] vybe-border">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-white/[0.08] bg-[#20232B] text-xs uppercase tracking-wider text-[#A4A6AE]">
                <tr>
                  <th className="px-5 py-3.5">Booking ID</th>
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Event</th>
                  <th className="px-4 py-3.5">Tickets</th>
                  <th className="px-4 py-3.5">Total</th>
                  <th className="px-4 py-3.5">Timestamp</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-4 font-mono text-xs text-[#A4A6AE]">{b.id}</td>
                    <td className="px-4 py-4">
                      <div className="font-medium text-[#F5F5F2]">{b.user?.name ?? 'User'}</div>
                      <div className="text-xs text-[#A4A6AE]">{b.user?.email}</div>
                    </td>
                    <td className="px-4 py-4 text-[#F5F5F2]">{b.event?.name ?? b.eventId}</td>
                    <td className="px-4 py-4 font-mono tabular-nums">{b.tickets}</td>
                    <td className="px-4 py-4 font-mono text-[#F5F5F2] tabular-nums">
                      {formatCurrency(b.totalPrice)}
                    </td>
                    <td className="px-4 py-4 text-xs text-[#A4A6AE]">
                      {formatEventDate(b.bookedAt)}
                    </td>
                    <td className="px-4 py-4">
                      <Badge tone={b.status === 'CONFIRMED' ? 'lime' : 'danger'}>
                        {b.status}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`View booking ${b.id}`}
                        onClick={() => setSelectedBooking(b)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-[#A4A6AE]">
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <Modal
        open={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title="Booking Record Details"
        maxWidthClass="max-w-lg"
      >
        {selectedBooking && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl bg-[#181A20] vybe-border p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-[#A4A6AE]">Booking ID</span>
                <span className="font-mono text-[#F5F5F2]">{selectedBooking.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A4A6AE]">Customer</span>
                <span className="text-[#F5F5F2]">
                  {selectedBooking.user?.name} ({selectedBooking.user?.email})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A4A6AE]">Event</span>
                <span className="text-[#F5F5F2]">{selectedBooking.event?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A4A6AE]">Tickets / Price</span>
                <span className="font-mono text-[#D6FF62]">
                  {selectedBooking.tickets} × · {formatCurrency(selectedBooking.totalPrice)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A4A6AE]">Booked At</span>
                <span className="text-[#F5F5F2]">
                  {formatDateTimeFull(selectedBooking.bookedAt)}
                </span>
              </div>
              {selectedBooking.cancelledAt && (
                <div className="flex justify-between">
                  <span className="text-[#A4A6AE]">Cancelled At</span>
                  <span className="text-red-300">
                    {formatDateTimeFull(selectedBooking.cancelledAt)}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center pt-1">
                <span className="text-[#A4A6AE]">Status</span>
                <Badge tone={selectedBooking.status === 'CONFIRMED' ? 'lime' : 'danger'}>
                  {selectedBooking.status}
                </Badge>
              </div>
            </div>
            <p className="text-[11px] text-[#A4A6AE]">
              Cancellations and seat restorations strictly follow owner &amp; event-start business
              rules.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
