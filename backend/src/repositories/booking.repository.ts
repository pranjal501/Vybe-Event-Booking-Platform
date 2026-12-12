import { Booking, Event, Prisma, Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AdminBookingsQuery } from '../validators/booking.validator';
import { serializeEvent } from './event.repository';

type BookingWithRelations = Booking & {
  event?: Event;
  user?: {
    id: string;
    name: string;
    email: string;
    role: Role;
  };
};

export function serializeBooking(booking: BookingWithRelations) {
  return {
    ...booking,
    totalPrice: booking.totalPrice.toFixed(2),
    ...(booking.event ? { event: serializeEvent(booking.event) } : {}),
  };
}

export const bookingRepository = {
  findByUserId(userId: string) {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  },

  async findManyAdmin(query: AdminBookingsQuery) {
    const where: Prisma.BookingWhereInput = {};

    if (query.eventId) {
      where.eventId = query.eventId;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (query.customer) {
      where.user = {
        OR: [
          { name: { contains: query.customer, mode: 'insensitive' } },
          { email: { contains: query.customer, mode: 'insensitive' } },
        ],
      };
    }

    if (query.startDate || query.endDate) {
      where.bookedAt = {
        ...(query.startDate ? { gte: query.startDate } : {}),
        ...(query.endDate ? { lte: query.endDate } : {}),
      };
    }

    if (query.bookingId) {
      const search = `%${query.bookingId}%`;
      const matchingRows = await prisma.$queryRaw<Array<{ id: string }>>`
        SELECT "id" FROM "bookings" WHERE "id"::text ILIKE ${search}
      `;
      where.id = { in: matchingRows.map((row) => row.id) };
    }

    const skip = (query.page - 1) * query.limit;

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        include: {
          event: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
        },
        orderBy: { bookedAt: 'desc' },
        skip,
        take: query.limit,
      }),
      prisma.booking.count({ where }),
    ]);

    return {
      bookings,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },

  async getAdminDashboardMetrics() {
    const now = new Date();
    const [
      totalEvents,
      upcomingEvents,
      totalBookings,
      confirmedBookings,
      cancelledBookings,
      confirmedAggregates,
    ] = await Promise.all([
      prisma.event.count(),
      prisma.event.count({ where: { eventDateTime: { gt: now } } }),
      prisma.booking.count(),
      prisma.booking.count({ where: { status: 'CONFIRMED' } }),
      prisma.booking.count({ where: { status: 'CANCELLED' } }),
      prisma.booking.aggregate({
        where: { status: 'CONFIRMED' },
        _sum: {
          tickets: true,
          totalPrice: true,
        },
      }),
    ]);

    const revenueDecimal = confirmedAggregates._sum.totalPrice ?? new Prisma.Decimal(0);

    return {
      totalEvents,
      upcomingEvents,
      totalBookings,
      confirmedBookings,
      confirmedTickets: confirmedAggregates._sum.tickets ?? 0,
      cancelledBookings,
      confirmedRevenue: revenueDecimal.toFixed(2),
    };
  },
};
