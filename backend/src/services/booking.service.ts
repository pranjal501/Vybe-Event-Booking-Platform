import { BookingStatus, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { bookingRepository, serializeBooking } from '../repositories/booking.repository';
import { serializeEvent } from '../repositories/event.repository';
import { AppError } from '../utils/AppError';
import { AdminBookingsQuery } from '../validators/booking.validator';

interface LockedEventRow {
  id: string;
  eventDateTime: Date;
  ticketPrice: Prisma.Decimal;
  totalSeats: number;
  availableSeats: number;
}

interface LockedBookingRow {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  status: BookingStatus;
}

export const bookingService = {
  async bookTickets(userId: string, eventId: string, tickets: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { emailVerified: true, status: true },
    });
    if (!user) {
      throw new AppError(401, 'User account not found', 'UNAUTHORIZED');
    }
    if (user.status === 'SUSPENDED') {
      throw new AppError(403, 'Your account has been suspended', 'ACCOUNT_SUSPENDED');
    }
    if (!user.emailVerified) {
      throw new AppError(
        403,
        'Please verify your email address before booking tickets.',
        'EMAIL_NOT_VERIFIED',
      );
    }

    return prisma.$transaction(async (tx) => {
      const lockedEvents = await tx.$queryRaw<LockedEventRow[]>`
        SELECT "id", "eventDateTime", "ticketPrice", "totalSeats", "availableSeats"
        FROM "events"
        WHERE "id" = ${eventId}::uuid
        FOR UPDATE
      `;

      const event = lockedEvents[0];
      if (!event) {
        throw new AppError(404, 'Event not found', 'EVENT_NOT_FOUND');
      }

      if (new Date(event.eventDateTime).getTime() <= Date.now()) {
        throw new AppError(
          400,
          'Cannot book tickets for an event that has already started or passed',
          'EVENT_PASSED',
        );
      }

      if (event.availableSeats === 0) {
        throw new AppError(409, 'This event is sold out', 'SOLD_OUT');
      }

      if (event.availableSeats < tickets) {
        throw new AppError(
          409,
          `Only ${event.availableSeats} seat(s) remaining for this event`,
          'INSUFFICIENT_SEATS',
        );
      }

      const updatedEvent = await tx.event.update({
        where: { id: eventId },
        data: {
          availableSeats: event.availableSeats - tickets,
        },
      });

      const exactTotalPrice = new Prisma.Decimal(event.ticketPrice).mul(tickets);

      const booking = await tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          totalPrice: exactTotalPrice,
          status: BookingStatus.CONFIRMED,
        },
        include: {
          event: true,
        },
      });

      return {
        booking: serializeBooking(booking),
        event: serializeEvent(updatedEvent),
      };
    });
  },

  async cancelBooking(userId: string, bookingId: string) {
    return prisma.$transaction(async (tx) => {
      const lockedBookings = await tx.$queryRaw<LockedBookingRow[]>`
        SELECT "id", "userId", "eventId", "tickets", "status"
        FROM "bookings"
        WHERE "id" = ${bookingId}::uuid
        FOR UPDATE
      `;

      const booking = lockedBookings[0];
      if (!booking) {
        throw new AppError(404, 'Booking not found', 'BOOKING_NOT_FOUND');
      }

      if (booking.userId !== userId) {
        throw new AppError(
          403,
          'You are not authorized to cancel this booking',
          'FORBIDDEN_BOOKING_ACCESS',
        );
      }

      if (booking.status === BookingStatus.CANCELLED) {
        throw new AppError(
          400,
          'This booking has already been cancelled',
          'ALREADY_CANCELLED',
        );
      }

      const lockedEvents = await tx.$queryRaw<LockedEventRow[]>`
        SELECT "id", "eventDateTime", "ticketPrice", "totalSeats", "availableSeats"
        FROM "events"
        WHERE "id" = ${booking.eventId}::uuid
        FOR UPDATE
      `;

      const event = lockedEvents[0];
      if (!event) {
        throw new AppError(404, 'Associated event not found', 'EVENT_NOT_FOUND');
      }

      if (new Date(event.eventDateTime).getTime() <= Date.now()) {
        throw new AppError(
          400,
          'Cannot cancel a booking after the event has started',
          'EVENT_ALREADY_STARTED',
        );
      }

      const restoredSeats = event.availableSeats + booking.tickets;
      if (restoredSeats > event.totalSeats) {
        throw new AppError(
          409,
          'Restoring seats would exceed total event capacity',
          'SEAT_CAPACITY_EXCEEDED',
        );
      }

      const [updatedEvent, updatedBooking] = await Promise.all([
        tx.event.update({
          where: { id: event.id },
          data: { availableSeats: restoredSeats },
        }),
        tx.booking.update({
          where: { id: booking.id },
          data: {
            status: BookingStatus.CANCELLED,
            cancelledAt: new Date(),
          },
          include: { event: true },
        }),
      ]);

      return {
        booking: serializeBooking(updatedBooking),
        event: serializeEvent(updatedEvent),
      };
    });
  },

  async addSeats(eventId: string, seatsToAdd: number) {
    return prisma.$transaction(async (tx) => {
      const lockedEvents = await tx.$queryRaw<LockedEventRow[]>`
        SELECT "id", "eventDateTime", "ticketPrice", "totalSeats", "availableSeats"
        FROM "events"
        WHERE "id" = ${eventId}::uuid
        FOR UPDATE
      `;

      const event = lockedEvents[0];
      if (!event) {
        throw new AppError(404, 'Event not found', 'EVENT_NOT_FOUND');
      }

      const newTotalSeats = event.totalSeats + seatsToAdd;
      if (newTotalSeats > 100000) {
        throw new AppError(
          400,
          'Total seats for an event cannot exceed 100,000',
          'SEAT_LIMIT_EXCEEDED',
        );
      }

      const updatedEvent = await tx.event.update({
        where: { id: eventId },
        data: {
          totalSeats: newTotalSeats,
          availableSeats: event.availableSeats + seatsToAdd,
        },
      });

      return serializeEvent(updatedEvent);
    });
  },

  async getMyBookings(userId: string) {
    const bookings = await bookingRepository.findByUserId(userId);
    return bookings.map(serializeBooking);
  },

  async getAllBookings(query: AdminBookingsQuery) {
    const result = await bookingRepository.findManyAdmin(query);
    return {
      bookings: result.bookings.map(serializeBooking),
      pagination: result.pagination,
    };
  },

  async getAdminDashboard() {
    return bookingRepository.getAdminDashboardMetrics();
  },
};
