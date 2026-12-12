export interface ApiEndpointMetric {
  method: string;
  path: string;
  requestCount: number;
  errorCount: number;
  avgLatencyMs: number;
  lastStatusCode: number;
  lastSeenAt: string;
}

export interface RecentApiError {
  id: string;
  method: string;
  path: string;
  statusCode: number;
  timestamp: string;
}

export interface RegisteredApiRoute {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  description: string;
  authRequired: boolean;
  adminOnly: boolean;
  category: 'Health' | 'Auth' | 'Events' | 'Bookings' | 'Admin';
}

interface InternalCounter {
  method: string;
  path: string;
  requestCount: number;
  errorCount: number;
  totalDurationMs: number;
  lastStatusCode: number;
  lastSeenAt: string;
}

const MAX_API_ERRORS = 25;
const counters = new Map<string, InternalCounter>();
const recentApiErrors: RecentApiError[] = [];
let totalRequests = 0;
let totalErrors = 0;

export const REGISTERED_API_ROUTES: RegisteredApiRoute[] = [
  { method: 'GET', path: '/', description: 'Root API welcome and version metadata', authRequired: false, adminOnly: false, category: 'Health' },
  { method: 'GET', path: '/api/health', description: 'API and PostgreSQL connectivity health', authRequired: false, adminOnly: false, category: 'Health' },
  { method: 'GET', path: '/api/health/database', description: 'Safe PostgreSQL ping and latency check', authRequired: false, adminOnly: false, category: 'Health' },

  { method: 'POST', path: '/api/auth/register', description: 'Register new customer account (USER role)', authRequired: false, adminOnly: false, category: 'Auth' },
  { method: 'POST', path: '/api/auth/login', description: 'Authenticate user and issue JWT', authRequired: false, adminOnly: false, category: 'Auth' },
  { method: 'GET', path: '/api/auth/me', description: 'Return authenticated user profile', authRequired: true, adminOnly: false, category: 'Auth' },

  { method: 'GET', path: '/api/events', description: 'List upcoming events with pagination, search & INR filters', authRequired: false, adminOnly: false, category: 'Events' },
  { method: 'GET', path: '/api/events/search', description: 'Search events by name, venue, category, date & INR price', authRequired: false, adminOnly: false, category: 'Events' },
  { method: 'GET', path: '/api/events/:id', description: 'Get full event details by ID', authRequired: false, adminOnly: false, category: 'Events' },
  { method: 'POST', path: '/api/events', description: 'Create event with unique code and INR ticket price', authRequired: true, adminOnly: true, category: 'Events' },
  { method: 'PUT', path: '/api/events/:id', description: 'Update event metadata or INR price', authRequired: true, adminOnly: true, category: 'Events' },
  { method: 'DELETE', path: '/api/events/:id', description: 'Delete event without confirmed bookings', authRequired: true, adminOnly: true, category: 'Events' },
  { method: 'POST', path: '/api/events/:id/book', description: 'Atomically book tickets in INR using PostgreSQL row locks', authRequired: true, adminOnly: false, category: 'Bookings' },
  { method: 'POST', path: '/api/events/:id/add-seats', description: 'Increase event seat capacity', authRequired: true, adminOnly: true, category: 'Events' },

  { method: 'GET', path: '/api/bookings/me', description: 'List bookings belonging to current user', authRequired: true, adminOnly: false, category: 'Bookings' },
  { method: 'POST', path: '/api/bookings/:id/cancel', description: 'Cancel confirmed booking before event start and restore seats', authRequired: true, adminOnly: false, category: 'Bookings' },
  { method: 'GET', path: '/api/bookings', description: 'List all platform bookings with filters and INR totals', authRequired: true, adminOnly: true, category: 'Bookings' },

  { method: 'GET', path: '/api/admin/dashboard', description: 'Legacy admin KPI summary with INR revenue', authRequired: true, adminOnly: true, category: 'Admin' },
  { method: 'GET', path: '/api/admin/analytics', description: 'Control Center overview, revenue analytics & charts in INR', authRequired: true, adminOnly: true, category: 'Admin' },
  { method: 'GET', path: '/api/admin/users', description: 'Search and filter registered users', authRequired: true, adminOnly: true, category: 'Admin' },
  { method: 'GET', path: '/api/admin/users/:id', description: 'Inspect user profile and booking history', authRequired: true, adminOnly: true, category: 'Admin' },
  { method: 'PATCH', path: '/api/admin/users/:id/role', description: 'Change user role with last-admin protection', authRequired: true, adminOnly: true, category: 'Admin' },
  { method: 'PATCH', path: '/api/admin/users/:id/status', description: 'Suspend or reactivate user account', authRequired: true, adminOnly: true, category: 'Admin' },
  { method: 'GET', path: '/api/admin/database-health', description: 'PostgreSQL health, latency, table counts & migrations', authRequired: true, adminOnly: true, category: 'Admin' },
  { method: 'GET', path: '/api/admin/api-routes', description: 'Registered API endpoint catalog and security flags', authRequired: true, adminOnly: true, category: 'Admin' },
  { method: 'GET', path: '/api/admin/api-metrics', description: 'Live API request counts, latency & recent errors', authRequired: true, adminOnly: true, category: 'Admin' },
  { method: 'GET', path: '/api/admin/system-health', description: 'Runtime health, uptime, activity stream & error log', authRequired: true, adminOnly: true, category: 'Admin' },
  { method: 'GET', path: '/api/admin/activity-logs', description: 'Paginated append-only administrator audit log', authRequired: true, adminOnly: true, category: 'Admin' },
];

export function normalizeApiPath(rawPath: string): string {
  return rawPath
    .split('?')[0]
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ':id');
}

export function recordApiRequest(method: string, path: string, statusCode: number, durationMs: number) {
  const normalizedPath = normalizeApiPath(path);
  const key = `${method.toUpperCase()} ${normalizedPath}`;
  const nowIso = new Date().toISOString();

  totalRequests += 1;
  const isError = statusCode >= 400;
  if (isError) {
    totalErrors += 1;
    recentApiErrors.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      method: method.toUpperCase(),
      path: normalizedPath,
      statusCode,
      timestamp: nowIso,
    });
    if (recentApiErrors.length > MAX_API_ERRORS) {
      recentApiErrors.length = MAX_API_ERRORS;
    }
  }

  const current = counters.get(key) ?? {
    method: method.toUpperCase(),
    path: normalizedPath,
    requestCount: 0,
    errorCount: 0,
    totalDurationMs: 0,
    lastStatusCode: statusCode,
    lastSeenAt: nowIso,
  };

  current.requestCount += 1;
  if (isError) current.errorCount += 1;
  current.totalDurationMs += durationMs;
  current.lastStatusCode = statusCode;
  current.lastSeenAt = nowIso;

  counters.set(key, current);
}

export function getApiMetricsSnapshot() {
  const endpoints: ApiEndpointMetric[] = Array.from(counters.values())
    .map((entry) => ({
      method: entry.method,
      path: entry.path,
      requestCount: entry.requestCount,
      errorCount: entry.errorCount,
      avgLatencyMs: Math.round((entry.totalDurationMs / entry.requestCount) * 100) / 100,
      lastStatusCode: entry.lastStatusCode,
      lastSeenAt: entry.lastSeenAt,
    }))
    .sort((a, b) => b.requestCount - a.requestCount);

  return {
    totalRequests,
    totalErrors,
    errorRatePercent: totalRequests > 0 ? Math.round((totalErrors / totalRequests) * 10000) / 100 : 0,
    endpoints,
    recentErrors: [...recentApiErrors],
  };
}
