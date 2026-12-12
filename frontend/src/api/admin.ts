import {
  AdminAnalyticsRange,
  AdminAnalyticsResponse,
  AdminApiMetricsResponse,
  AdminApiRoutesResponse,
  AdminDatabaseHealth,
  AdminSystemHealth,
  AdminUserDetails,
  AdminUserSummary,
  AuditLogEntry,
  Pagination,
  UserRole,
  UserStatus,
} from '../types';
import { apiClient } from './client';

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const adminApi = {
  async getAnalytics(range: AdminAnalyticsRange = '30d') {
    const { data } = await apiClient.get<ApiEnvelope<AdminAnalyticsResponse>>('/admin/analytics', {
      params: { range },
    });
    return data.data;
  },

  async getSystemHealth() {
    const { data } = await apiClient.get<ApiEnvelope<AdminSystemHealth>>('/admin/system-health');
    return data.data;
  },

  async getDatabaseHealth() {
    const { data } = await apiClient.get<ApiEnvelope<AdminDatabaseHealth>>('/admin/database-health');
    return data.data;
  },

  async getApiRoutes() {
    const { data } = await apiClient.get<ApiEnvelope<AdminApiRoutesResponse>>('/admin/api-routes');
    return data.data;
  },

  async getApiMetrics() {
    const { data } = await apiClient.get<ApiEnvelope<AdminApiMetricsResponse>>('/admin/api-metrics');
    return data.data;
  },

  async listActivityLogs(params: {
    q?: string;
    actionType?: string;
    targetEntity?: string;
    page?: number;
    limit?: number;
  }) {
    const cleanParams: Record<string, string | number> = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') cleanParams[k] = v;
    });
    const { data } = await apiClient.get<
      ApiEnvelope<{ logs: AuditLogEntry[]; pagination: Pagination }>
    >('/admin/activity-logs', { params: cleanParams });
    return data.data;
  },

  async listUsers(params: {
    q?: string;
    role?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) {
    const cleanParams: Record<string, string | number> = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') cleanParams[k] = v;
    });
    const { data } = await apiClient.get<
      ApiEnvelope<{ users: AdminUserSummary[]; pagination: Pagination }>
    >('/admin/users', { params: cleanParams });
    return data.data;
  },

  async getUser(id: string) {
    const { data } = await apiClient.get<ApiEnvelope<AdminUserDetails>>(`/admin/users/${id}`);
    return data.data;
  },

  async changeUserRole(id: string, role: UserRole) {
    const { data } = await apiClient.patch<ApiEnvelope<{ user: AdminUserSummary }>>(
      `/admin/users/${id}/role`,
      { role },
    );
    return data.data.user;
  },

  async changeUserStatus(id: string, status: UserStatus) {
    const { data } = await apiClient.patch<ApiEnvelope<{ user: AdminUserSummary }>>(
      `/admin/users/${id}/status`,
      { status },
    );
    return data.data.user;
  },
};
