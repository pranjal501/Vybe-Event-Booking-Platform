import { EventsSearchParams, Pagination, VybeEvent } from '../types';
import { apiClient } from './client';

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface EventFormPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  description: string;
  eventDateTime: string;
  ticketPrice: number;
  totalSeats: number;
  imageUrl: string;
}

export const eventsApi = {
  async list(params: EventsSearchParams = {}) {
    const cleanParams: Record<string, string | number | boolean> = {};
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '' && value !== null) {
        cleanParams[key] = value;
      }
    });
    const endpoint =
      cleanParams.q ||
      cleanParams.name ||
      cleanParams.venue ||
      cleanParams.category ||
      cleanParams.startDate ||
      cleanParams.endDate ||
      cleanParams.minPrice ||
      cleanParams.maxPrice
        ? '/events/search'
        : '/events';

    const { data } = await apiClient.get<
      ApiEnvelope<{ events: VybeEvent[]; pagination: Pagination }>
    >(endpoint, { params: cleanParams });
    return data.data;
  },

  async getById(id: string) {
    const { data } = await apiClient.get<ApiEnvelope<{ event: VybeEvent }>>(`/events/${id}`);
    return data.data.event;
  },

  async create(payload: EventFormPayload) {
    const { data } = await apiClient.post<ApiEnvelope<{ event: VybeEvent }>>('/events', payload);
    return data.data.event;
  },

  async update(id: string, payload: Partial<EventFormPayload>) {
    const { data } = await apiClient.put<ApiEnvelope<{ event: VybeEvent }>>(
      `/events/${id}`,
      payload,
    );
    return data.data.event;
  },

  async remove(id: string) {
    await apiClient.delete(`/events/${id}`);
  },

  async addSeats(id: string, seats: number) {
    const { data } = await apiClient.post<ApiEnvelope<{ event: VybeEvent }>>(
      `/events/${id}/add-seats`,
      { seats },
    );
    return data.data.event;
  },
};
