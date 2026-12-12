import { AdminDashboardMetrics, Booking, Pagination, VybeEvent } from '../types';
import { apiClient } from './client';

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const bookingsApi = {
  async book(eventId: string, tickets: number) {
    const { data } = await apiClient.post<ApiEnvelope<{ booking: Booking; event: VybeEvent }>>(
      `/events/${eventId}/book`,
      { tickets },
    );
    return data.data;
  },

  async myBookings() {
    const { data } = await apiClient.get<ApiEnvelope<{ bookings: Booking[] }>>('/bookings/me');
    return data.data.bookings;
  },

  async cancel(bookingId: string) {
    const { data } = await apiClient.post<ApiEnvelope<{ booking: Booking; event: VybeEvent }>>(
      `/bookings/${bookingId}/cancel`,
    );
    return data.data;
  },

  async listAllAdmin(params: {
    bookingId?: string;
    customer?: string;
    eventId?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }) {
    const cleanParams: Record<string, string | number> = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') {
        cleanParams[k] = v;
      }
    });
    const { data } = await apiClient.get<
      ApiEnvelope<{ bookings: Booking[]; pagination: Pagination }>
    >('/bookings', { params: cleanParams });
    return data.data;
  },

  async getAdminDashboard() {
    const { data } = await apiClient.get<ApiEnvelope<AdminDashboardMetrics>>('/admin/dashboard');
    return data.data;
  },
};
