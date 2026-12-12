import { z } from 'zod';

export const bookTicketsSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid event ID'),
  }),
  body: z.object({
    tickets: z
      .number({
        required_error: 'Ticket quantity is required',
        invalid_type_error: 'Ticket quantity must be a whole number',
      })
      .int('Ticket quantity must be an integer')
      .min(1, 'Must book at least 1 ticket')
      .max(1000, 'Cannot book more than 1000 tickets at once'),
  }),
});

export const addSeatsSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid event ID'),
  }),
  body: z.object({
    seats: z
      .number({
        required_error: 'Seat count is required',
        invalid_type_error: 'Seat count must be a whole number',
      })
      .int('Seat count must be an integer')
      .min(1, 'Must add at least 1 seat')
      .max(100000, 'Cannot add more than 100,000 seats'),
  }),
});

export const bookingIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid booking ID'),
  }),
});

export const adminBookingsQuerySchema = z.object({
  query: z.object({
    bookingId: z.string().trim().optional(),
    customer: z.string().trim().optional(),
    eventId: z.string().uuid('Invalid event ID filter').optional(),
    status: z.enum(['CONFIRMED', 'CANCELLED']).optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
});

export type AdminBookingsQuery = z.infer<typeof adminBookingsQuerySchema>['query'];
