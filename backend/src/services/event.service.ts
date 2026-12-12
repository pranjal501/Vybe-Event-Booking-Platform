import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { eventRepository, serializeEvent } from '../repositories/event.repository';
import { AppError } from '../utils/AppError';
import {
  CreateEventInput,
  SearchEventsQuery,
  UpdateEventInput,
} from '../validators/event.validator';

export const eventService = {
  async createEvent(input: CreateEventInput) {
    const existing = await eventRepository.findByEventCode(input.eventCode);
    if (existing) {
      throw new AppError(409, 'An event with this event code already exists', 'DUPLICATE_EVENT_CODE');
    }

    const event = await eventRepository.create(input);
    return serializeEvent(event);
  },

  async listEvents(query: SearchEventsQuery) {
    const result = await eventRepository.findMany(query);
    return {
      events: result.events.map(serializeEvent),
      pagination: result.pagination,
    };
  },

  async getEventById(id: string) {
    const event = await eventRepository.findById(id);
    if (!event) {
      throw new AppError(404, 'Event not found', 'EVENT_NOT_FOUND');
    }
    return serializeEvent(event);
  },

  async updateEvent(id: string, input: UpdateEventInput) {
    const existing = await eventRepository.findById(id);
    if (!existing) {
      throw new AppError(404, 'Event not found', 'EVENT_NOT_FOUND');
    }

    if (input.eventCode && input.eventCode !== existing.eventCode) {
      const collision = await eventRepository.findByEventCode(input.eventCode);
      if (collision) {
        throw new AppError(
          409,
          'An event with this event code already exists',
          'DUPLICATE_EVENT_CODE',
        );
      }
    }

    const updateData: Prisma.EventUpdateInput = {};
    if (input.eventCode !== undefined) updateData.eventCode = input.eventCode;
    if (input.name !== undefined) updateData.name = input.name;
    if (input.venue !== undefined) updateData.venue = input.venue;
    if (input.category !== undefined) updateData.category = input.category;
    if (input.description !== undefined) updateData.description = input.description;
    if (input.eventDateTime !== undefined) updateData.eventDateTime = input.eventDateTime;
    if (input.imageUrl !== undefined) updateData.imageUrl = input.imageUrl;
    if (input.ticketPrice !== undefined) {
      updateData.ticketPrice = new Prisma.Decimal(input.ticketPrice.toFixed(2));
    }

    if (input.totalSeats !== undefined) {
      const bookedSeats = existing.totalSeats - existing.availableSeats;
      if (input.totalSeats < bookedSeats) {
        throw new AppError(
          400,
          `Total seats cannot be reduced below already booked seats (${bookedSeats})`,
          'INVALID_SEAT_COUNT',
        );
      }
      updateData.totalSeats = input.totalSeats;
      updateData.availableSeats = input.totalSeats - bookedSeats;
    }

    const updated = await eventRepository.update(id, updateData);
    return serializeEvent(updated);
  },

  async deleteEvent(id: string) {
    await prisma.$transaction(async (tx) => {
      const existing = await tx.event.findUnique({ where: { id } });
      if (!existing) {
        throw new AppError(404, 'Event not found', 'EVENT_NOT_FOUND');
      }

      const confirmedCount = await tx.booking.count({
        where: { eventId: id, status: 'CONFIRMED' },
      });

      if (confirmedCount > 0) {
        throw new AppError(
          409,
          'Cannot delete an event that has confirmed bookings',
          'EVENT_HAS_CONFIRMED_BOOKINGS',
        );
      }

      await tx.booking.deleteMany({
        where: { eventId: id, status: 'CANCELLED' },
      });

      await tx.event.delete({ where: { id } });
    });
  },
};
