import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:4000/api';
export const TOKEN_STORAGE_KEY = 'vybe_auth_token';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export type ApiErrorKind = 'database' | 'backend' | 'network' | 'auth' | 'server' | 'client';

export interface ClassifiedApiError {
  kind: ApiErrorKind;
  title: string;
  message: string;
  status?: number;
}

export function classifyApiError(
  error: unknown,
  fallback = 'Something went wrong while communicating with VYBE.',
): ClassifiedApiError {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      kind: 'network',
      title: 'Network Connection Lost',
      message: 'You appear to be offline. Check your internet connection and retry.',
    };
  }

  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const serverCode = error.response?.data?.error?.code as string | undefined;
    const serverMessage = error.response?.data?.error?.message as string | undefined;

    if (!error.response) {
      return {
        kind: 'backend',
        title: 'Backend Service Unavailable',
        message: 'Could not reach the VYBE API server. Verify the backend is running and retry.',
      };
    }

    if (status === 503 || serverCode === 'DATABASE_UNAVAILABLE') {
      return {
        kind: 'database',
        title: 'Database Unavailable',
        message:
          serverMessage ||
          'The PostgreSQL database is temporarily unreachable. Please try again shortly.',
        status,
      };
    }

    if (status === 401 || status === 403) {
      return {
        kind: 'auth',
        title: status === 401 ? 'Authentication Required' : 'Access Restricted',
        message: serverMessage || 'Please sign in with the appropriate permissions.',
        status,
      };
    }

    if (status && status >= 500) {
      return {
        kind: 'server',
        title: 'Server Error',
        message: serverMessage || 'An unexpected server error occurred. Please retry.',
        status,
      };
    }

    return {
      kind: 'client',
      title: 'Request Error',
      message: serverMessage || error.message || fallback,
      status,
    };
  }

  return {
    kind: 'backend',
    title: 'Backend Service Unavailable',
    message: error instanceof Error && error.message ? error.message : fallback,
  };
}

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  return classifyApiError(error, fallback).message;
}
