import { Event, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { CreateEventInput, SearchEventsQuery } from '../validators/event.validator';

export function serializeEvent(event: Event) {
  return {
    ...event,
    ticketPrice: event.ticketPrice.toFixed(2),
  };
}

export const eventRepository = {
  findById(id: string) {
    return prisma.event.findUnique({ where: { id } });
  },

  findByEventCode(eventCode: string) {
    return prisma.event.findUnique({ where: { eventCode } });
  },

  create(data: CreateEventInput) {
    return prisma.event.create({
      data: {
        eventCode: data.eventCode,
        name: data.name,
        venue: data.venue,
        category: data.category,
        description: data.description,
        eventDateTime: data.eventDateTime,
        ticketPrice: new Prisma.Decimal(data.ticketPrice.toFixed(2)),
        totalSeats: data.totalSeats,
        availableSeats: data.totalSeats,
        imageUrl: data.imageUrl,
      },
    });
  },

  update(id: string, data: Prisma.EventUpdateInput) {
    return prisma.event.update({
      where: { id },
      data,
    });
  },

  async findMany(query: SearchEventsQuery) {
    const andConditions: Prisma.EventWhereInput[] = [];

    if (query.q) {
      andConditions.push({
        OR: [
          { name: { contains: query.q, mode: 'insensitive' } },
          { venue: { contains: query.q, mode: 'insensitive' } },
          { category: { contains: query.q, mode: 'insensitive' } },
          { eventCode: { contains: query.q, mode: 'insensitive' } },
        ],
      });
    }

    if (query.name) {
      andConditions.push({ name: { contains: query.name, mode: 'insensitive' } });
    }

    if (query.venue) {
      andConditions.push({ venue: { contains: query.venue, mode: 'insensitive' } });
    }

    if (query.category && query.category !== 'All') {
      andConditions.push({ category: { equals: query.category, mode: 'insensitive' } });
    }

    if (query.upcomingOnly) {
      andConditions.push({ eventDateTime: { gt: new Date() } });
    }

    if (query.startDate) {
      andConditions.push({ eventDateTime: { gte: query.startDate } });
    }

    if (query.endDate) {
      andConditions.push({ eventDateTime: { lte: query.endDate } });
    }

    if (query.minPrice !== undefined) {
      andConditions.push({
        ticketPrice: { gte: new Prisma.Decimal(query.minPrice.toFixed(2)) },
      });
    }

    if (query.maxPrice !== undefined) {
      andConditions.push({
        ticketPrice: { lte: new Prisma.Decimal(query.maxPrice.toFixed(2)) },
      });
    }

    if (query.availability === 'available') {
      andConditions.push({ availableSeats: { gt: 0 } });
    } else if (query.availability === 'low') {
      andConditions.push({ availableSeats: { gt: 0, lte: 25 } });
    } else if (query.availability === 'sold_out') {
      andConditions.push({ availableSeats: 0 });
    }

    const where: Prisma.EventWhereInput =
      andConditions.length > 0 ? { AND: andConditions } : {};

    const orderBy: Prisma.EventOrderByWithRelationInput =
      query.sortBy === 'price'
        ? { ticketPrice: query.sortOrder }
        : { eventDateTime: query.sortOrder };

    const skip = (query.page - 1) * query.limit;

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        orderBy,
        skip,
        take: query.limit,
      }),
      prisma.event.count({ where }),
    ]);

    return {
      events,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  },
};
