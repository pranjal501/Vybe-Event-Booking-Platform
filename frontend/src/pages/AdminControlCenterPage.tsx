import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  Calendar,
  ClipboardList,
  Database,
  Edit3,
  Eye,
  LayoutDashboard,
  Plus,
  Search,
  Ticket,
  Trash2,
  Users,
  Webhook,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { adminApi } from '../api/admin';
import { bookingsApi } from '../api/bookings';
import { getApiErrorMessage } from '../api/client';
import { EventFormPayload, eventsApi } from '../api/events';
import { ActivityLogsModule } from '../components/admin/ActivityLogsModule';
import {
  DonutStatusChart,
  HorizontalDistributionChart,
  RevenueLineSummary,
  TimeSeriesBarChart,
} from '../components/admin/AdminCharts';
import { AnalyticsModule } from '../components/admin/AnalyticsModule';
import { ApiManagementModule } from '../components/admin/ApiManagementModule';
import { BookingsModule } from '../components/admin/BookingsModule';
import { DatabaseManagementModule } from '../components/admin/DatabaseManagementModule';
import { EventFormModal } from '../components/admin/EventFormModal';
import { SystemHealthModule } from '../components/admin/SystemHealthModule';
import { UsersModule } from '../components/admin/UsersModule';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState, Skeleton } from '../components/ui/Feedback';
import { Modal } from '../components/ui/Modal';
import { AdminAnalyticsRange, EVENT_CATEGORIES, VybeEvent } from '../types';
import { formatCurrency, formatEventDate } from '../utils/format';

type ControlCenterSection =
  | 'overview'
  | 'users'
  | 'events'
  | 'bookings'
  | 'analytics'
  | 'database'
  | 'api'
  | 'health'
  | 'logs';

const NAV_ITEMS: Array<{
  id: ControlCenterSection;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'users', label: 'User Management', icon: <Users className="h-4 w-4" /> },
  { id: 'events', label: 'Event Management', icon: <Calendar className="h-4 w-4" /> },
  { id: 'bookings', label: 'Booking Management', icon: <Ticket className="h-4 w-4" /> },
  { id: 'analytics', label: 'Revenue & Analytics', icon: <BarChart3 className="h-4 w-4" /> },
  { id: 'database', label: 'Database Management', icon: <Database className="h-4 w-4" /> },
  { id: 'api', label: 'API Management', icon: <Webhook className="h-4 w-4" /> },
  { id: 'health', label: 'System Monitoring', icon: <Activity className="h-4 w-4" /> },
  { id: 'logs', label: 'Audit Logs', icon: <ClipboardList className="h-4 w-4" /> },
];

export function AdminControlCenterPage() {
  const queryClient = useQueryClient();

  const [section, setSection] = useState<ControlCenterSection>('overview');
  const [range, setRange] = useState<AdminAnalyticsRange>('30d');

  // Event Management filters & modals
  const [eventSearch, setEventSearch] = useState('');
  const [eventCategory, setEventCategory] = useState('');
  const [eventAvailability, setEventAvailability] = useState<'all' | 'available' | 'low' | 'sold_out'>('all');
  const [eventStartDate, setEventStartDate] = useState('');

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<VybeEvent | null>(null);
  const [formServerError, setFormServerError] = useState<string | null>(null);

  const [seatModalEvent, setSeatModalEvent] = useState<VybeEvent | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState('25');
  const [deleteTarget, setDeleteTarget] = useState<VybeEvent | null>(null);
  const [inspectEvent, setInspectEvent] = useState<VybeEvent | null>(null);

  const { data: analytics, isLoading: loadingAnalytics } = useQuery({
    queryKey: ['admin', 'analytics', range],
    queryFn: () => adminApi.getAnalytics(range),
  });

  const { data: eventsData, isLoading: loadingEvents } = useQuery({
    queryKey: [
      'admin',
      'events',
      eventSearch,
      eventCategory,
      eventAvailability,
      eventStartDate,
    ],
    queryFn: () =>
      eventsApi.list({
        q: eventSearch.trim() || undefined,
        category: eventCategory || undefined,
        availability: eventAvailability !== 'all' ? eventAvailability : undefined,
        startDate: eventStartDate || undefined,
        sortBy: 'date',
        sortOrder: 'asc',
        limit: 50,
      }),
  });

  const { data: eventBookingsData, isLoading: loadingEventBookings } = useQuery({
    queryKey: ['admin', 'event-bookings', inspectEvent?.id],
    queryFn: () => bookingsApi.listAllAdmin({ eventId: inspectEvent!.id, limit: 50 }),
    enabled: Boolean(inspectEvent),
  });

  const invalidateAll = async () => {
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
      await invalidateAll();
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
      await invalidateAll();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, 'Could not add seats')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => eventsApi.remove(id),
    onSuccess: async () => {
      toast.success('Event deleted');
      setDeleteTarget(null);
      await invalidateAll();
    },
    onError: (error) => toast.error(getApiErrorMessage(error, 'Cannot delete event')),
  });

  const events = eventsData?.events ?? [];
  const revenueMap = new Map(
    (analytics?.charts.revenueByEvent ?? []).map((item) => [item.eventId, item.revenue]),
  );

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-8 pb-20">
      <div className="flex flex-col gap-8 lg:flex-row">
        {/* Sidebar Navigation */}
        <aside className="lg:w-64 shrink-0">
          <div className="sticky top-24 rounded-2xl bg-[#181A20] vybe-border p-4 space-y-4">
            <div className="px-2 pt-1">
              <Badge tone="lavender">Control Center</Badge>
              <h1 className="mt-2 font-display text-lg font-extrabold text-[#F5F5F2]">
                VYBE Operations
              </h1>
              <p className="text-xs text-[#A4A6AE]">Real-time backend administration</p>
            </div>

            <nav className="flex flex-row gap-1.5 overflow-x-auto lg:flex-col pb-1 lg:pb-0">
              {NAV_ITEMS.map((item) => {
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    className={`flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-xs font-medium transition-colors text-left ${
                      active
                        ? 'bg-[#D6FF62] text-[#101114] font-semibold'
                        : 'text-[#A4A6AE] hover:bg-white/5 hover:text-[#F5F5F2]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Content Workspace */}
        <div className="min-w-0 flex-1 space-y-6">
          {/* Header Bar */}
          <div className="flex flex-col gap-4 border-b border-white/[0.09] pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-[#F5F5F2]">
                {NAV_ITEMS.find((n) => n.id === section)?.label}
              </h2>
              <p className="mt-0.5 text-xs text-[#A4A6AE]">
                Backed live by PostgreSQL transactions, RBAC, and append-only audit logs.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {section === 'overview' && (
                <div className="flex gap-1 rounded-xl bg-[#181A20] vybe-border p-1">
                  {(['7d', '30d', '90d', 'all'] as AdminAnalyticsRange[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRange(r)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                        range === r
                          ? 'bg-[#D6FF62] text-[#101114] font-semibold'
                          : 'text-[#A4A6AE] hover:text-[#F5F5F2]'
                      }`}
                    >
                      {r === 'all' ? 'All' : r}
                    </button>
                  ))}
                </div>
              )}

              <Button
                variant="primary"
                size="sm"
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
          </div>

          {/* MODULE 1: OVERVIEW */}
          {section === 'overview' && (
            <div className="space-y-6">
              {loadingAnalytics || !analytics ? (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <Skeleton key={i} className="h-24 rounded-2xl" />
                  ))}
                </div>
              ) : (
                <>
                  {/* Overview KPI Cards */}
                  <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 xl:grid-cols-5">
                    {[
                      { label: 'Total Users', value: analytics.overview.totalUsers },
                      { label: 'Total Events', value: analytics.overview.totalEvents },
                      { label: 'Upcoming Events', value: analytics.overview.upcomingEvents, accent: 'lavender' },
                      { label: 'Completed Events', value: analytics.overview.completedEvents },
                      { label: 'Total Bookings', value: analytics.overview.totalBookings },
                      { label: 'Confirmed Bookings', value: analytics.overview.confirmedBookings, accent: 'lime' },
                      { label: 'Cancelled Bookings', value: analytics.overview.cancelledBookings },
                      { label: 'Total Tickets Sold', value: analytics.overview.totalTicketsSold },
                      { label: 'Available Seats', value: analytics.overview.availableSeats },
                      {
                        label: 'Confirmed Revenue',
                        value: formatCurrency(analytics.overview.confirmedRevenue),
                        accent: 'lime',
                      },
                    ].map((kpi) => (
                      <div key={kpi.label} className="rounded-2xl bg-[#181A20] vybe-border p-4">
                        <span className="text-xs text-[#A4A6AE]">{kpi.label}</span>
                        <p
                          className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
                            kpi.accent === 'lime'
                              ? 'text-[#D6FF62]'
                              : kpi.accent === 'lavender'
                                ? 'text-[#B9A5FF]'
                                : 'text-[#F5F5F2]'
                          }`}
                        >
                          {kpi.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* 6 Real-Data Charts */}
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    <TimeSeriesBarChart
                      title="Bookings Over Time"
                      subtitle="Daily confirmed & cancelled bookings"
                      items={analytics.charts.bookingsOverTime.map((d) => ({
                        label: d.date,
                        value: d.confirmed,
                        secondary: d.cancelled,
                        formattedValue: `${d.confirmed} ok / ${d.cancelled} cxl`,
                      }))}
                    />
                    <RevenueLineSummary items={analytics.charts.revenueOverTime} />
                    <TimeSeriesBarChart
                      title="User Registration Trends"
                      subtitle="New member signups per day"
                      items={analytics.charts.userRegistrationsOverTime.map((u) => ({
                        label: u.date,
                        value: u.count,
                      }))}
                    />
                    <DonutStatusChart
                      confirmed={analytics.overview.confirmedBookings}
                      cancelled={analytics.overview.cancelledBookings}
                    />
                    <HorizontalDistributionChart
                      title="Event Category Distribution"
                      subtitle="Events & confirmed ticket volume by category"
                      rows={analytics.charts.eventCategoryDistribution.map((c) => ({
                        label: c.category,
                        value: c.eventCount,
                        rightLabel: `${c.eventCount} events · ${c.ticketsSold} tix`,
                        accent: 'lavender',
                      }))}
                    />
                    <HorizontalDistributionChart
                      title="Most Popular Events"
                      subtitle="Ranked by confirmed tickets sold"
                      rows={analytics.charts.mostPopularEvents.map((ev) => ({
                        label: ev.name,
                        value: ev.ticketsSold,
                        rightLabel: `${ev.ticketsSold}/${ev.totalSeats} sold`,
                        accent: 'lime',
                      }))}
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {/* MODULE 2: USER MANAGEMENT */}
          {section === 'users' && <UsersModule />}

          {/* MODULE 3: EVENT MANAGEMENT */}
          {section === 'events' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A4A6AE]" />
                  <input
                    type="text"
                    value={eventSearch}
                    onChange={(e) => setEventSearch(e.target.value)}
                    placeholder="Search events, code, venue..."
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

                <select
                  value={eventAvailability}
                  onChange={(e) =>
                    setEventAvailability(
                      e.target.value as 'all' | 'available' | 'low' | 'sold_out',
                    )
                  }
                  aria-label="Filter events by availability"
                  className="h-10 rounded-xl bg-[#181A20] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
                >
                  <option value="all">All Availability</option>
                  <option value="available">Seats Available (&gt; 0)</option>
                  <option value="low">Low Inventory (&le; 25)</option>
                  <option value="sold_out">Sold Out (0)</option>
                </select>

                <input
                  type="date"
                  value={eventStartDate}
                  onChange={(e) => setEventStartDate(e.target.value)}
                  aria-label="Filter events from date"
                  className="h-10 rounded-xl bg-[#181A20] vybe-border px-3 text-xs text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
                />
              </div>

              {loadingEvents ? (
                <Skeleton className="h-64 w-full rounded-2xl" />
              ) : events.length === 0 ? (
                <EmptyState
                  icon={<Calendar className="h-6 w-6" />}
                  title="No matching events"
                  description="Adjust filters or create a new event."
                />
              ) : (
                <div className="overflow-x-auto rounded-2xl bg-[#181A20] vybe-border">
                  <table className="w-full min-w-[920px] text-left text-sm">
                    <thead className="border-b border-white/[0.08] bg-[#20232B] text-xs uppercase tracking-wider text-[#A4A6AE]">
                      <tr>
                        <th className="px-5 py-3.5">Event</th>
                        <th className="px-4 py-3.5">Category</th>
                        <th className="px-4 py-3.5">Date</th>
                        <th className="px-4 py-3.5">Price</th>
                        <th className="px-4 py-3.5">Seats</th>
                        <th className="px-4 py-3.5">Revenue</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {events.map((ev) => (
                        <tr key={ev.id} className="hover:bg-white/[0.02]">
                          <td className="px-5 py-4">
                            <Link
                              to={`/events/${ev.id}`}
                              className="font-semibold text-[#F5F5F2] hover:text-[#D6FF62]"
                            >
                              {ev.name}
                            </Link>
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
                          <td className="px-4 py-4 font-mono tabular-nums">
                            {formatCurrency(ev.ticketPrice)}
                          </td>
                          <td className="px-4 py-4 font-mono text-xs tabular-nums">
                            <span className="text-[#D6FF62] font-semibold">
                              {ev.availableSeats}
                            </span>
                            <span className="text-[#A4A6AE]"> / {ev.totalSeats}</span>
                          </td>
                          <td className="px-4 py-4 font-mono text-xs text-[#F5F5F2] tabular-nums">
                            {formatCurrency(revenueMap.get(ev.id) ?? '0.00')}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="ghost"
                                size="sm"
                                title="View Event Bookings"
                                aria-label={`Bookings for ${ev.name}`}
                                onClick={() => setInspectEvent(ev)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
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
            </div>
          )}

          {/* MODULE 4: BOOKING MANAGEMENT */}
          {section === 'bookings' && <BookingsModule events={events} />}

          {/* MODULE 5: REVENUE & ANALYTICS */}
          {section === 'analytics' && analytics && (
            <AnalyticsModule analytics={analytics} range={range} onRangeChange={setRange} />
          )}

          {/* MODULE 6: DATABASE MANAGEMENT */}
          {section === 'database' && <DatabaseManagementModule />}

          {/* MODULE 7: API MANAGEMENT */}
          {section === 'api' && <ApiManagementModule />}

          {/* MODULE 8: SYSTEM MONITORING */}
          {section === 'health' && <SystemHealthModule />}

          {/* MODULE 9: AUDIT LOGS */}
          {section === 'logs' && <ActivityLogsModule />}
        </div>
      </div>

      {/* Create/Edit Event Modal */}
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
              <label
                htmlFor="add-seats-input"
                className="block text-xs font-medium text-[#A4A6AE] mb-1.5"
              >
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
        description="Events with confirmed bookings cannot be deleted."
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

      {/* Inspect Event Bookings Modal */}
      <Modal
        open={Boolean(inspectEvent)}
        onClose={() => setInspectEvent(null)}
        title={inspectEvent ? `Bookings: ${inspectEvent.name}` : 'Event Bookings'}
        maxWidthClass="max-w-2xl"
      >
        {inspectEvent && (
          <div className="space-y-4 max-h-[65vh] overflow-y-auto">
            <div className="flex flex-wrap gap-3 text-xs">
              <Badge tone="lime">
                {inspectEvent.availableSeats} / {inspectEvent.totalSeats} available
              </Badge>
              <Badge tone="lavender">
                Revenue: {formatCurrency(revenueMap.get(inspectEvent.id) ?? '0.00')}
              </Badge>
            </div>

            {loadingEventBookings ? (
              <Skeleton className="h-32 w-full" />
            ) : !eventBookingsData || eventBookingsData.bookings.length === 0 ? (
              <p className="text-xs text-[#A4A6AE]">No bookings placed for this event yet.</p>
            ) : (
              <div className="space-y-2">
                {eventBookingsData.bookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between rounded-xl bg-[#181A20] vybe-border px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#F5F5F2]">
                        {b.user?.name} ({b.user?.email})
                      </p>
                      <p className="font-mono text-[#A4A6AE]">{b.id}</p>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="font-mono text-[#F5F5F2]">
                        {b.tickets} tix · {formatCurrency(b.totalPrice)}
                      </p>
                      <Badge tone={b.status === 'CONFIRMED' ? 'lime' : 'danger'}>
                        {b.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
