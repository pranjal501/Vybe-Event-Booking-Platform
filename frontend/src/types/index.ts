export type UserRole = 'USER' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'SUSPENDED';
export type BookingStatus = 'CONFIRMED' | 'CANCELLED';
export type AdminAnalyticsRange = '7d' | '30d' | '90d' | 'all';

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
  status?: UserStatus;
  emailVerified: boolean;
  emailVerifiedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface EmailVerificationDelivery {
  required: boolean;
  emailDelivered: boolean;
  provider?: 'smtp' | 'ethereal' | 'unconfigured';
  previewUrl?: string | null;
  error?: string;
}

export interface UserStats {
  totalBookings: number;
  totalTicketsBooked: number;
  upcomingBookings: number;
}

export interface AuthResponse {
  user: User;
  token: string;
  emailVerification?: EmailVerificationDelivery;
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
  availability?: 'all' | 'available' | 'low' | 'sold_out';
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

export interface AdminAnalyticsResponse {
  range: AdminAnalyticsRange;
  overview: {
    totalUsers: number;
    verifiedUsers: number;
    unverifiedUsers: number;
    suspendedUsers: number;
    totalEvents: number;
    upcomingEvents: number;
    completedEvents: number;
    totalBookings: number;
    confirmedBookings: number;
    cancelledBookings: number;
    totalTicketsSold: number;
    availableSeats: number;
    confirmedRevenue: string;
    averageBookingValue: string;
    confirmationRate: number;
  };
  charts: {
    bookingsOverTime: Array<{ date: string; confirmed: number; cancelled: number }>;
    revenueOverTime: Array<{ date: string; revenue: string }>;
    userRegistrationsOverTime: Array<{ date: string; count: number }>;
    eventCategoryDistribution: Array<{
      category: string;
      eventCount: number;
      ticketsSold: number;
      revenue: string;
    }>;
    bookingStatusDistribution: Array<{ status: 'CONFIRMED' | 'CANCELLED'; count: number }>;
    mostPopularEvents: Array<{
      eventId: string;
      eventCode: string;
      name: string;
      category: string;
      ticketsSold: number;
      availableSeats: number;
      totalSeats: number;
      revenue: string;
    }>;
    revenueByEvent: Array<{
      eventId: string;
      eventCode: string;
      name: string;
      category: string;
      bookingsCount: number;
      ticketsSold: number;
      revenue: string;
    }>;
  };
}

export interface AdminUserSummary extends User {
  status: UserStatus;
  totalBookings: number;
}

export interface AdminUserDetails {
  user: AdminUserSummary;
  bookings: Booking[];
}

export interface AdminSystemHealth {
  apiStatus: string;
  database: {
    status: 'connected' | 'disconnected';
    latencyMs: number;
  };
  uptimeSeconds: number;
  version: string;
  serverTime: string;
  environment: {
    nodeEnv: string;
    nodeVersion: string;
    port: number;
    smtpConfigured: boolean;
    emailProvider: string;
  };
  recentErrors: Array<{
    id: string;
    code: string;
    statusCode: number;
    message: string;
    path: string;
    method: string;
    timestamp: string;
  }>;
  recentActivity: Array<{
    id: string;
    type: string;
    summary: string;
    timestamp: string;
  }>;
}

export interface AuditLogEntry {
  id: string;
  adminUserId: string;
  actionType: string;
  targetEntity: string;
  targetEntityId: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  adminUser: {
    id: string;
    name: string;
    email: string;
  };
}
