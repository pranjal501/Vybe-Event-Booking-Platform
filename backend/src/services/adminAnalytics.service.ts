import { Prisma } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { getApiMetricsSnapshot, REGISTERED_API_ROUTES } from '../utils/apiMetricsStore';
import { getRecentOperationalErrors } from '../utils/errorLogStore';
import { AnalyticsRange } from '../validators/admin.validator';

function getSafeDatabaseName(): string {
  try {
    const parsed = new URL(env.DATABASE_URL);
    return parsed.pathname.replace(/^\//, '') || 'vybe';
  } catch {
    return 'vybe';
  }
}

function getStartDateForRange(range: AnalyticsRange): Date | null {
  if (range === 'all') return null;
  const daysMap: Record<'7d' | '30d' | '90d', number> = {
    '7d': 7,
    '30d': 30,
    '90d': 90,
  };
  const d = new Date();
  d.setDate(d.getDate() - daysMap[range]);
  d.setHours(0, 0, 0, 0);
  return d;
}

function toDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export const adminAnalyticsService = {
  async getAnalytics(range: AnalyticsRange) {
    const now = new Date();
    const startDate = getStartDateForRange(range);
    const dateFilter = startDate ? { gte: startDate } : undefined;

    const [
      totalUsers,
      suspendedUsers,
      totalEvents,
      upcomingEvents,
      completedEvents,
      seatAgg,
      allEvents,
      bookingsInRange,
      usersInRange,
      confirmedBookingsAll,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { status: 'SUSPENDED' } }),
      prisma.event.count(),
      prisma.event.count({ where: { eventDateTime: { gt: now } } }),
      prisma.event.count({ where: { eventDateTime: { lte: now } } }),
      prisma.event.aggregate({
        _sum: { availableSeats: true },
      }),
      prisma.event.findMany({
        select: {
          id: true,
          eventCode: true,
          name: true,
          category: true,
          availableSeats: true,
          totalSeats: true,
        },
      }),
      prisma.booking.findMany({
        where: dateFilter ? { bookedAt: dateFilter } : undefined,
        include: {
          event: {
            select: {
              id: true,
              eventCode: true,
              name: true,
              category: true,
            },
          },
        },
        orderBy: { bookedAt: 'asc' },
      }),
      prisma.user.findMany({
        where: dateFilter ? { createdAt: dateFilter } : undefined,
        select: { createdAt: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.booking.findMany({
        where: { status: 'CONFIRMED' },
        select: {
          eventId: true,
          tickets: true,
          totalPrice: true,
        },
      }),
    ]);

    let confirmedBookings = 0;
    let cancelledBookings = 0;
    let totalTicketsSold = 0;
    let confirmedRevenue = new Prisma.Decimal(0);

    const bookingsByDayMap = new Map<string, { confirmed: number; cancelled: number }>();
    const revenueByDayMap = new Map<string, Prisma.Decimal>();
    const revenueByEventMap = new Map<
      string,
      {
        eventId: string;
        eventCode: string;
        name: string;
        category: string;
        bookingsCount: number;
        ticketsSold: number;
        revenue: Prisma.Decimal;
      }
    >();
    const categoryStatsMap = new Map<
      string,
      { category: string; eventCount: number; ticketsSold: number; revenue: Prisma.Decimal }
    >();

    for (const ev of allEvents) {
      const existingCat = categoryStatsMap.get(ev.category) ?? {
        category: ev.category,
        eventCount: 0,
        ticketsSold: 0,
        revenue: new Prisma.Decimal(0),
      };
      existingCat.eventCount += 1;
      categoryStatsMap.set(ev.category, existingCat);
    }

    for (const b of bookingsInRange) {
      const day = toDayKey(b.bookedAt);
      const dayCounts = bookingsByDayMap.get(day) ?? { confirmed: 0, cancelled: 0 };

      if (b.status === 'CONFIRMED') {
        confirmedBookings += 1;
        totalTicketsSold += b.tickets;
        confirmedRevenue = confirmedRevenue.add(b.totalPrice);
        dayCounts.confirmed += 1;

        const prevRev = revenueByDayMap.get(day) ?? new Prisma.Decimal(0);
        revenueByDayMap.set(day, prevRev.add(b.totalPrice));

        const evEntry = revenueByEventMap.get(b.eventId) ?? {
          eventId: b.eventId,
          eventCode: b.event.eventCode,
          name: b.event.name,
          category: b.event.category,
          bookingsCount: 0,
          ticketsSold: 0,
          revenue: new Prisma.Decimal(0),
        };
        evEntry.bookingsCount += 1;
        evEntry.ticketsSold += b.tickets;
        evEntry.revenue = evEntry.revenue.add(b.totalPrice);
        revenueByEventMap.set(b.eventId, evEntry);

        const catEntry = categoryStatsMap.get(b.event.category) ?? {
          category: b.event.category,
          eventCount: 0,
          ticketsSold: 0,
          revenue: new Prisma.Decimal(0),
        };
        catEntry.ticketsSold += b.tickets;
        catEntry.revenue = catEntry.revenue.add(b.totalPrice);
        categoryStatsMap.set(b.event.category, catEntry);
      } else {
        cancelledBookings += 1;
        dayCounts.cancelled += 1;
      }

      bookingsByDayMap.set(day, dayCounts);
    }

    const totalBookings = bookingsInRange.length;
    const averageBookingValue =
      confirmedBookings > 0
        ? confirmedRevenue.div(confirmedBookings).toFixed(2)
        : '0.00';
    const confirmationRate =
      totalBookings > 0 ? Math.round((confirmedBookings / totalBookings) * 1000) / 10 : 0;

    const userRegistrationsMap = new Map<string, number>();
    for (const u of usersInRange) {
      const day = toDayKey(u.createdAt);
      userRegistrationsMap.set(day, (userRegistrationsMap.get(day) ?? 0) + 1);
    }

    const bookingsOverTime = Array.from(bookingsByDayMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, counts]) => ({ date, ...counts }));

    const revenueOverTime = Array.from(revenueByDayMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, rev]) => ({ date, revenue: rev.toFixed(2) }));

    const userRegistrationsOverTime = Array.from(userRegistrationsMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, count }));

    const eventCategoryDistribution = Array.from(categoryStatsMap.values()).map((c) => ({
      category: c.category,
      eventCount: c.eventCount,
      ticketsSold: c.ticketsSold,
      revenue: c.revenue.toFixed(2),
    }));

    // Popularity across all confirmed bookings for accurate capacity vs sold context
    const allConfirmedByEvent = new Map<string, { ticketsSold: number; revenue: Prisma.Decimal }>();
    for (const b of confirmedBookingsAll) {
      const cur = allConfirmedByEvent.get(b.eventId) ?? {
        ticketsSold: 0,
        revenue: new Prisma.Decimal(0),
      };
      cur.ticketsSold += b.tickets;
      cur.revenue = cur.revenue.add(b.totalPrice);
      allConfirmedByEvent.set(b.eventId, cur);
    }

    const mostPopularEvents = allEvents
      .map((ev) => {
        const stats = allConfirmedByEvent.get(ev.id);
        return {
          eventId: ev.id,
          eventCode: ev.eventCode,
          name: ev.name,
          category: ev.category,
          ticketsSold: stats?.ticketsSold ?? 0,
          availableSeats: ev.availableSeats,
          totalSeats: ev.totalSeats,
          revenue: (stats?.revenue ?? new Prisma.Decimal(0)).toFixed(2),
        };
      })
      .sort((a, b) => b.ticketsSold - a.ticketsSold)
      .slice(0, 6);

    const revenueByEvent = Array.from(revenueByEventMap.values())
      .sort((a, b) => b.revenue.comparedTo(a.revenue))
      .map((item) => ({
        ...item,
        revenue: item.revenue.toFixed(2),
      }));

    return {
      range,
      currency: 'INR' as const,
      overview: {
        totalUsers,
        suspendedUsers,
        totalEvents,
        upcomingEvents,
        completedEvents,
        totalBookings,
        confirmedBookings,
        cancelledBookings,
        totalTicketsSold,
        availableSeats: seatAgg._sum.availableSeats ?? 0,
        confirmedRevenue: confirmedRevenue.toFixed(2),
        averageBookingValue,
        confirmationRate,
      },
      charts: {
        bookingsOverTime,
        revenueOverTime,
        userRegistrationsOverTime,
        eventCategoryDistribution,
        bookingStatusDistribution: [
          { status: 'CONFIRMED' as const, count: confirmedBookings },
          { status: 'CANCELLED' as const, count: cancelledBookings },
        ],
        mostPopularEvents,
        revenueByEvent,
      },
    };
  },

  async getSystemHealth() {
    let dbStatus: 'connected' | 'disconnected' = 'connected';
    let latencyMs = 0;

    try {
      const start = performance.now();
      await prisma.$queryRaw`SELECT 1`;
      latencyMs = Math.round((performance.now() - start) * 100) / 100;
    } catch {
      dbStatus = 'disconnected';
    }

    const [recentUsers, recentBookings, recentAudits] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: { id: true, name: true, email: true, createdAt: true },
      }),
      prisma.booking.findMany({
        orderBy: { updatedAt: 'desc' },
        take: 6,
        include: {
          user: { select: { name: true, email: true } },
          event: { select: { name: true, eventCode: true } },
        },
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: {
          adminUser: { select: { name: true, email: true } },
        },
      }),
    ]);

    const recentActivity = [
      ...recentUsers.map((u) => ({
        id: `user-${u.id}`,
        type: 'USER_REGISTERED',
        summary: `New registration: ${u.name} (${u.email})`,
        timestamp: u.createdAt.toISOString(),
      })),
      ...recentBookings.map((b) => ({
        id: `booking-${b.id}`,
        type: b.status === 'CANCELLED' ? 'BOOKING_CANCELLED' : 'BOOKING_CONFIRMED',
        summary:
          b.status === 'CANCELLED'
            ? `${b.user.name} cancelled ${b.tickets} ticket(s) for ${b.event.name}`
            : `${b.user.name} booked ${b.tickets} ticket(s) for ${b.event.name}`,
        timestamp: (b.cancelledAt ?? b.bookedAt).toISOString(),
      })),
      ...recentAudits.map((a) => ({
        id: `audit-${a.id}`,
        type: a.actionType,
        summary: `Admin ${a.adminUser.name}: ${a.actionType} on ${a.targetEntity} (${a.targetEntityId.slice(0, 8)}...)`,
        timestamp: a.createdAt.toISOString(),
      })),
    ]
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 15);

    return {
      apiStatus: 'ok',
      database: {
        status: dbStatus,
        latencyMs,
      },
      uptimeSeconds: Math.floor(process.uptime()),
      version: '1.0.0',
      serverTime: new Date().toISOString(),
      environment: {
        nodeEnv: env.NODE_ENV,
        nodeVersion: process.version,
        port: env.PORT,
        currency: 'INR',
      },
      recentErrors: getRecentOperationalErrors(),
      recentActivity,
    };
  },

  async getDatabaseHealth() {
    let status: 'connected' | 'disconnected' = 'connected';
    let latencyMs = 0;

    try {
      const start = performance.now();
      await prisma.$queryRaw`SELECT 1`;
      latencyMs = Math.round((performance.now() - start) * 100) / 100;
    } catch {
      status = 'disconnected';
    }

    const [users, events, bookings, auditLogs, rawMigrations] = await Promise.all([
      prisma.user.count(),
      prisma.event.count(),
      prisma.booking.count(),
      prisma.auditLog.count(),
      prisma.$queryRaw<
        Array<{
          migration_name: string;
          finished_at: Date | null;
          applied_steps_count: number;
          rolled_back_at: Date | null;
        }>
      >`SELECT migration_name, finished_at, applied_steps_count, rolled_back_at FROM "_prisma_migrations" ORDER BY started_at DESC LIMIT 20`.catch(
        () => [],
      ),
    ]);

    const recentErrors = getRecentOperationalErrors().filter(
      (err) => err.code === 'INTERNAL_ERROR' || err.statusCode >= 500,
    );

    const history = rawMigrations.map((m) => ({
      name: m.migration_name,
      finishedAt: m.finished_at ? m.finished_at.toISOString() : null,
      appliedStepsCount: Number(m.applied_steps_count),
      status: m.rolled_back_at ? 'rolled_back' : m.finished_at ? 'applied' : 'pending',
    }));

    return {
      status,
      databaseName: getSafeDatabaseName(),
      engine: 'PostgreSQL',
      latencyMs,
      checkedAt: new Date().toISOString(),
      tableCounts: {
        users,
        events,
        bookings,
        auditLogs,
      },
      migrations: {
        totalApplied: history.filter((m) => m.status === 'applied').length,
        hasPending: history.some((m) => m.status === 'pending'),
        history,
      },
      recentErrors,
    };
  },

  getRegisteredApiRoutes() {
    return {
      baseUrl: '/api',
      totalRoutes: REGISTERED_API_ROUTES.length,
      routes: REGISTERED_API_ROUTES,
    };
  },

  getApiMetrics() {
    return getApiMetricsSnapshot();
  },
};
