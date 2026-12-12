export type UserRole = 'USER' | 'ADMIN';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export const EVENT_CATEGORIES = [
  'Music',
  'Technology',
  'Sports',
  'Theatre',
  'Conferences',
  'Art and Culture',
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  updatedAt?: string;
}

export interface UserStats {
  totalBookings: number;
  totalTicketsBooked: number;
  upcomingBookings: number;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface VybeEvent {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory | string;
  description: string;
  eventDateTime: string;
  ticketPrice: string;
  totalSeats: number;
  availableSeats: number;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  event?: VybeEvent;
  user?: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface EventsSearchParams {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
  sortBy?: 'date' | 'price';
  sortOrder?: 'asc' | 'desc';
  upcomingOnly?: boolean;
  page?: number;
  limit?: number;
}

export interface AdminDashboardMetrics {
  totalEvents: number;
  upcomingEvents: number;
  totalBookings: number;
  confirmedBookings: number;
  confirmedTickets: number;
  cancelledBookings: number;
  confirmedRevenue: string;
}
