import { z } from 'zod';

export const EVENT_CATEGORIES = [
  'Music',
  'Technology',
  'Sports',
  'Theatre',
  'Conferences',
  'Art and Culture',
] as const;

export const createEventSchema = z.object({
  body: z.object({
    eventCode: z
      .string({ required_error: 'Event code is required' })
      .trim()
      .min(2, 'Event code must be at least 2 characters')
      .max(50, 'Event code must be at most 50 characters'),
    name: z
      .string({ required_error: 'Event name is required' })
      .trim()
      .min(3, 'Event name must be at least 3 characters')
      .max(150, 'Event name must be at most 150 characters'),
    venue: z
      .string({ required_error: 'Venue is required' })
      .trim()
      .min(3, 'Venue must be at least 3 characters')
      .max(200, 'Venue must be at most 200 characters'),
    category: z.enum(EVENT_CATEGORIES, {
      errorMap: () => ({
        message: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`,
      }),
    }),
    description: z
      .string({ required_error: 'Description is required' })
      .trim()
      .min(10, 'Description must be at least 10 characters')
      .max(5000, 'Description must be at most 5000 characters'),
    eventDateTime: z.coerce.date({
      required_error: 'Event date and time is required',
      invalid_type_error: 'Invalid event date and time',
    }),
    ticketPrice: z.coerce
      .number({ required_error: 'Ticket price is required' })
      .finite('Ticket price must be a valid number')
      .min(0, 'Ticket price cannot be negative')
      .max(1000000, 'Ticket price is too high'),
    totalSeats: z.coerce
      .number({ required_error: 'Total seats is required' })
      .int('Total seats must be an integer')
      .min(1, 'Total seats must be at least 1')
      .max(100000, 'Total seats cannot exceed 100,000'),
    imageUrl: z
      .string({ required_error: 'Cover image URL is required' })
      .trim()
      .url('Cover image URL must be a valid URL'),
  }),
});

export const updateEventSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid event ID'),
  }),
  body: z
    .object({
      eventCode: z.string().trim().min(2).max(50).optional(),
      name: z.string().trim().min(3).max(150).optional(),
      venue: z.string().trim().min(3).max(200).optional(),
      category: z.enum(EVENT_CATEGORIES).optional(),
      description: z.string().trim().min(10).max(5000).optional(),
      eventDateTime: z.coerce.date().optional(),
      ticketPrice: z.coerce.number().finite().min(0).max(1000000).optional(),
      totalSeats: z.coerce.number().int().min(1).max(100000).optional(),
      imageUrl: z.string().trim().url().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

export const eventIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid event ID'),
  }),
});

export const searchEventsSchema = z.object({
  query: z.object({
    q: z.string().trim().optional(),
    name: z.string().trim().optional(),
    venue: z.string().trim().optional(),
    category: z.string().trim().optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    sortBy: z.enum(['date', 'price']).default('date'),
    sortOrder: z.enum(['asc', 'desc']).default('asc'),
    upcomingOnly: z
      .enum(['true', 'false'])
      .transform((v) => v === 'true')
      .optional(),
    availability: z.enum(['all', 'available', 'low', 'sold_out']).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  }),
});

export type CreateEventInput = z.infer<typeof createEventSchema>['body'];
export type UpdateEventInput = z.infer<typeof updateEventSchema>['body'];
export type SearchEventsQuery = z.infer<typeof searchEventsSchema>['query'];
