import { AuthResponse, User, UserStats } from '../types';
import { apiClient } from './client';

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const authApi = {
  async register(payload: { name: string; email: string; password: string }) {
    const { data } = await apiClient.post<ApiEnvelope<AuthResponse>>('/auth/register', payload);
    return data.data;
  },

  async login(payload: { email: string; password: string }) {
    const { data } = await apiClient.post<ApiEnvelope<AuthResponse>>('/auth/login', payload);
    return data.data;
  },

  async me() {
    const { data } = await apiClient.get<ApiEnvelope<{ user: User; stats: UserStats }>>('/auth/me');
    return data.data;
  },
};
