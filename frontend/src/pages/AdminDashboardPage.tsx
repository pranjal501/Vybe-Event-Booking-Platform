import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  DollarSign,
  Edit3,
  Eye,
  Plus,
  Search,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { bookingsApi } from '../api/bookings';
import { getApiErrorMessage } from '../api/client';
import { EventFormPayload, eventsApi } from '../api/events';
import { EventFormModal } from '../components/admin/EventFormModal';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState, Skeleton } from '../components/ui/Feedback';
import { Modal } from '../components/ui/Modal';
import { EVENT_CATEGORIES, VybeEvent } from '../types';
import { formatCurrency, formatEventDate } from '../utils/format';

export function AdminDashboardPage() {
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'events' | 'bookings'>('events');
  const [eventSearch, setEventSearch] = useState('');
  const [eventCategory, setEventCategory] = useState('');

  const [bookingIdSearch, setBookingIdSearch] = useState('');
  const [bookingEventFilter, setBookingEventFilter] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('');

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<VybeEvent | null>(null);
  const [formServerError, setFormServerError] = useState<string | null>(null);

  const [seatModalEvent, setSeatModalEvent] = useState<VybeEvent | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState('25');

  const [deleteTarget, setDeleteTarget] = useState<VybeEvent | null>(null);

  const { data: metrics, isLoading: loadingMetrics } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => bookingsApi.getAdminDashboard(),
  });

  const { data: eventsData, isLoading: loadingEvents } = useQuery({
    queryKey: ['admin', 'events', eventSearch, eventCategory],
    queryFn: () =>
      eventsApi.list({
        q: eventSearch.trim() || undefined,
        category: eventCategory || undefined,
        sortBy: 'date',
        sortOrder: 'asc',
        limit: 50,
      }),
  });

  const { data: allBookingsData, isLoading: loadingBookings } = useQuery({
    queryKey: [
      'admin',
      'bookings',
      bookingIdSearch,
      bookingEventFilter,
      bookingStatusFilter,
    ],
    queryFn: () =>
      bookingsApi.listAllAdmin({
        bookingId: bookingIdSearch.trim() || undefined,
        eventId: bookingEventFilter || undefined,
        status: bookingStatusFilter || undefined,
        limit: 50,
      }),
  });

  const invalidateAdminData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin'] }),
      queryClient.invalidateQueries({ queryKey: ['events'] }),
      queryClient.invalidateQueries({ queryKey: ['event'] }),
    ]);
  };

  const handleSaveEvent = async (payload: EventFormPayload) => {
    setFormServerError(null);
    try {
      if (editingEvent) {
        await eventsApi.update(editingEvent.id, payload);
        toast.success('Event updated successfully');
      } else {
        await eventsApi.create(payload);
        toast.success('Event created successfully');
      }
      setEventModalOpen(false);
      setEditingEvent(null);
      await invalidateAdminData();
    } catch (error) {
      const msg = getApiErrorMessage(error, 'Failed to save event');
      setFormServerError(msg);
      toast.error(msg);
    }
  };

  const addSeatsMutation = useMutation({
    mutationFn: ({ id, seats }: { id: string; seats: number }) => eventsApi.addSeats(id, seats),
    onSuccess: async (updated) => {
      toast.success(`Updated capacity for ${updated.name}: ${updated.availableSeats} available`);
      setSeatModalEvent(null);
      await invalidateAdminData();
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Could not add seats'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => eventsApi.remove(id),
    onSuccess: async () => {
      toast.success('Event deleted');
      setDeleteTarget(null);
      await invalidateAdminData();
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, 'Cannot delete event'));
    },
  });

  const events = eventsData?.events ?? [];
  const adminBookings = allBookingsData?.bookings ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 pb-20">
      {/* Admin Header */}
      <div className="flex flex-col gap-4 border-b border-white/[0.09] pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge tone="lavender">Administrator Console</Badge>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-[#F5F5F2] sm:text-4xl">
            VYBE Operations & Inventory
          </h1>
          <p className="mt-1.5 text-sm text-[#A4A6AE]">
            Manage curated events, seat allocations, and live booking activity.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => {
            setEditingEvent(null);
            setFormServerError(null);
            setEventModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Event
        </Button>
      </div>

      {/* Overview KPI Grid */}
      <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {loadingMetrics || !metrics ? (
          Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-28 rounded-2xl" />
          ))
        ) : (
          <>
            <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
              <div className="flex items-center justify-between text-xs text-[#A4A6AE]">
                <span>Total Events</span>
                <Calendar className="h-4 w-4 text-[#B9A5FF]" />
              </div>
              <p className="mt-3 font-mono text-2xl font-bold text-[#F5F5F2] tabular-nums">
                {metrics.totalEvents}
              </p>
            </div>

            <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
              <div className="flex items-center justify-between text-xs text-[#A4A6AE]">
                <span>Upcoming Events</span>
                <Calendar className="h-4 w-4 text-[#D6FF62]" />
              </div>
              <p className="mt-3 font-mono text-2xl font-bold text-[#F5F5F2] tabular-nums">
                {metrics.upcomingEvents}
              </p>
            </div>

            <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
              <div className="flex items-center justify-between text-xs text-[#A4A6AE]">
                <span>Total Bookings</span>
                <Ticket className="h-4 w-4 text-[#B9A5FF]" />
              </div>
              <p className="mt-3 font-mono text-2xl font-bold text-[#F5F5F2] tabular-nums">
                {metrics.totalBookings}
              </p>
            </div>

            <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
              <div className="flex items-center justify-between text-xs text-[#A4A6AE]">
                <span>Confirmed Tickets</span>
                <Users className="h-4 w-4 text-[#D6FF62]" />
              </div>
              <p className="mt-3 font-mono text-2xl font-bold text-[#F5F5F2] tabular-nums">
                {metrics.confirmedTickets}
              </p>
            </div>

            <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
              <div className="flex items-center justify-between text-xs text-[#A4A6AE]">
                <span>Cancelled Bookings</span>
              </div>
              <p className="mt-3 font-mono text-2xl font-bold text-red-300 tabular-nums">
                {metrics.cancelledBookings}
              </p>
            </div>

            <div className="rounded-2xl bg-[#20232B] vybe-border p-5">
              <div className="flex items-center justify-between text-xs text-[#A4A6AE]">
                <span>Confirmed Revenue</span>
                <DollarSign className="h-4 w-4 text-[#D6FF62]" />
              </div>
              <p className="mt-3 font-mono text-2xl font-bold text-[#D6FF62] tabular-nums">
                {formatCurrency(metrics.confirmedRevenue)}
              </p>
            </div>
          </>
        )}
      </section>

      {/* Section Switcher */}
      <div className="mt-10 flex items-center gap-2 border-b border-white/[0.09] pb-4">
        <button
          type="button"
          onClick={() => setActiveTab('events')}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'events'
              ? 'bg-[#D6FF62] text-[#101114] font-semibold'
              : 'bg-[#181A20] text-[#A4A6AE] hover:text-[#F5F5F2]'
          }`}
        >
          Event Management ({events.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('bookings')}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'bookings'
              ? 'bg-[#D6FF62] text-[#101114] font-semibold'
              : 'bg-[#181A20] text-[#A4A6AE] hover:text-[#F5F5F2]'
          }`}
        >
          Booking Management ({adminBookings.length})
        </button>
      </div>

      {/* Events Tab */}
      {activeTab === 'events' && (
        <section className="mt-6 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A4A6AE]" />
              <input
                type="text"
                value={eventSearch}
                onChange={(e) => setEventSearch(e.target.value)}
                placeholder="Search events by name, code, or venue..."
                aria-label="Search admin events"
                className="h-10 w-full rounded-xl bg-[#181A20] vybe-border pl-9 pr-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
              />
            </div>

            <select
              value={eventCategory}
              onChange={(e) => setEventCategory(e.target.value)}
              aria-label="Filter admin events by category"
              className="h-10 rounded-xl bg-[#181A20] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
            >
              <option value="">All Categories</option>
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {loadingEvents ? (
            <Skeleton className="h-64 w-full rounded-2xl" />
          ) : events.length === 0 ? (
            <EmptyState
              icon={<Calendar className="h-6 w-6" />}
              title="No events match your filter"
              description="Create a new event or clear your search query."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl bg-[#181A20] vybe-border">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-white/[0.08] bg-[#20232B] text-xs uppercase tracking-wider text-[#A4A6AE]">
                  <tr>
                    <th className="px-5 py-3.5">Event</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Price</th>
                    <th className="px-4 py-3.5">Seats</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {events.map((ev) => (
                    <tr key={ev.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-[#F5F5F2]">{ev.name}</div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-[#A4A6AE]">
                          <span className="font-mono text-[#B9A5FF]">{ev.eventCode}</span>
                          <span>·</span>
                          <span>{ev.venue}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <Badge tone="default">{ev.category}</Badge>
                      </td>
                      <td className="px-4 py-4 text-xs text-[#A4A6AE]">
                        {formatEventDate(ev.eventDateTime)}
                      </td>
                      <td className="px-4 py-4 font-mono text-[#F5F5F2] tabular-nums">
                        {formatCurrency(ev.ticketPrice)}
                      </td>
                      <td className="px-4 py-4 font-mono text-xs tabular-nums">
                        <span className="text-[#D6FF62] font-semibold">{ev.availableSeats}</span>
                        <span className="text-[#A4A6AE]"> / {ev.totalSeats}</span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <Link to={`/events/${ev.id}`} title="View Event">
                            <Button variant="ghost" size="sm" aria-label={`View ${ev.name}`}>
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setSeatModalEvent(ev);
                              setSeatsToAdd('25');
                            }}
                          >
                            + Seats
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Edit ${ev.name}`}
                            onClick={() => {
                              setEditingEvent(ev);
                              setFormServerError(null);
                              setEventModalOpen(true);
                            }}
                          >
                            <Edit3 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            aria-label={`Delete ${ev.name}`}
                            onClick={() => setDeleteTarget(ev)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Bookings Tab */}
      {activeTab === 'bookings' && (
        <section className="mt-6 space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A4A6AE]" />
              <input
                type="text"
                value={bookingIdSearch}
                onChange={(e) => setBookingIdSearch(e.target.value)}
                placeholder="Search by Booking ID..."
                aria-label="Search by booking ID"
                className="h-10 w-full rounded-xl bg-[#181A20] vybe-border pl-9 pr-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
              />
            </div>

            <select
              value={bookingEventFilter}
              onChange={(e) => setBookingEventFilter(e.target.value)}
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
              value={bookingStatusFilter}
              onChange={(e) => setBookingStatusFilter(e.target.value)}
              aria-label="Filter bookings by status"
              className="h-10 rounded-xl bg-[#181A20] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          {loadingBookings ? (
            <Skeleton className="h-64 w-full rounded-2xl" />
          ) : adminBookings.length === 0 ? (
            <EmptyState
              icon={<Ticket className="h-6 w-6" />}
              title="No bookings found"
              description="No bookings match your selected filters."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl bg-[#181A20] vybe-border">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-white/[0.08] bg-[#20232B] text-xs uppercase tracking-wider text-[#A4A6AE]">
                  <tr>
                    <th className="px-5 py-3.5">Booking ID</th>
                    <th className="px-4 py-3.5">Attendee</th>
                    <th className="px-4 py-3.5">Event</th>
                    <th className="px-4 py-3.5">Tickets</th>
                    <th className="px-4 py-3.5">Total</th>
                    <th className="px-4 py-3.5">Booked</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {adminBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-4 font-mono text-xs text-[#A4A6AE]">{b.id}</td>
                      <td className="px-4 py-4">
                        <div className="font-medium text-[#F5F5F2]">{b.user?.name ?? 'User'}</div>
                        <div className="text-xs text-[#A4A6AE]">{b.user?.email}</div>
                      </td>
                      <td className="px-4 py-4 text-[#F5F5F2]">
                        {b.event?.name ?? b.eventId}
                      </td>
                      <td className="px-4 py-4 font-mono tabular-nums">{b.tickets}</td>
                      <td className="px-4 py-4 font-mono text-[#F5F5F2] tabular-nums">
                        {formatCurrency(b.totalPrice)}
                      </td>
                      <td className="px-4 py-4 text-xs text-[#A4A6AE]">
                        {formatEventDate(b.bookedAt)}
                      </td>
                      <td className="px-5 py-4">
                        <Badge tone={b.status === 'CONFIRMED' ? 'lime' : 'danger'}>
                          {b.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Event Create / Edit Modal */}
      <EventFormModal
        open={eventModalOpen}
        onClose={() => {
          setEventModalOpen(false);
          setEditingEvent(null);
          setFormServerError(null);
        }}
        editingEvent={editingEvent}
        onSubmitPayload={handleSaveEvent}
        serverError={formServerError}
      />

      {/* Add Seats Modal */}
      <Modal
        open={Boolean(seatModalEvent)}
        onClose={() => setSeatModalEvent(null)}
        title="Add Seats to Event"
        description={
          seatModalEvent
            ? `Current inventory for ${seatModalEvent.name}: ${seatModalEvent.availableSeats} / ${seatModalEvent.totalSeats} seats.`
            : undefined
        }
      >
        {seatModalEvent && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Number(seatsToAdd);
              if (!Number.isInteger(parsed) || parsed < 1) {
                toast.error('Enter a valid positive whole number of seats');
                return;
              }
              addSeatsMutation.mutate({ id: seatModalEvent.id, seats: parsed });
            }}
            className="space-y-4"
          >
            <div>
              <label htmlFor="add-seats-input" className="block text-xs font-medium text-[#A4A6AE] mb-1.5">
                Additional Seats
              </label>
              <input
                id="add-seats-input"
                type="number"
                min="1"
                max="50000"
                value={seatsToAdd}
                onChange={(e) => setSeatsToAdd(e.target.value)}
                className="h-11 w-full rounded-xl bg-[#101114] vybe-border px-3.5 font-mono text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="secondary" type="button" onClick={() => setSeatModalEvent(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" loading={addSeatsMutation.isPending}>
                Add Seats
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete this event?"
        description="Events with confirmed bookings cannot be deleted. Cancelled records will be cleaned up safely."
      >
        {deleteTarget && (
          <div className="space-y-5">
            <div className="rounded-xl bg-[#181A20] vybe-border p-4 text-sm">
              <p className="font-semibold text-[#F5F5F2]">{deleteTarget.name}</p>
              <p className="mt-1 font-mono text-xs text-[#A4A6AE]">{deleteTarget.eventCode}</p>
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                loading={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleteTarget.id)}
              >
                Delete Event
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
