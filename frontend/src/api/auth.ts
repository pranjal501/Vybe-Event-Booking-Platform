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

  async verifyEmail(token: string) {
    const { data } = await apiClient.post<
      ApiEnvelope<{ user: User; alreadyVerified: boolean }>
    >('/auth/verify-email', { token });
    return data.data;
  },

  async resendVerification(email: string) {
    const { data } = await apiClient.post<
      ApiEnvelope<{
        message: string;
        emailDelivered: boolean;
        provider?: string;
        previewUrl?: string | null;
        error?: string;
      }>
    >('/auth/resend-verification', { email });
    return data.data;
  },
};
