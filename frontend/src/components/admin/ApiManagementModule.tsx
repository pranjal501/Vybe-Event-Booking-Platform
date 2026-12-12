import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Globe, Lock, RefreshCw, Shield, Webhook } from 'lucide-react';
import { adminApi } from '../../api/admin';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Feedback';

const METHOD_TONE: Record<string, 'lime' | 'lavender' | 'default' | 'danger' | 'neutral'> = {
  GET: 'lime',
  POST: 'lavender',
  PUT: 'default',
  PATCH: 'default',
  DELETE: 'danger',
};

export function ApiManagementModule() {
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const routesQuery = useQuery({
    queryKey: ['admin', 'api-routes'],
    queryFn: () => adminApi.getApiRoutes(),
  });

  const metricsQuery = useQuery({
    queryKey: ['admin', 'api-metrics'],
    queryFn: () => adminApi.getApiMetrics(),
  });

  if (routesQuery.isLoading || metricsQuery.isLoading) {
    return <Skeleton className="h-72 w-full rounded-2xl" />;
  }

  const routesData = routesQuery.data;
  const metricsData = metricsQuery.data;
  const filteredRoutes =
    routesData?.routes.filter(
      (r) => categoryFilter === 'ALL' || r.category === categoryFilter,
    ) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#F5F5F2]">
            API Registry &amp; Traffic Metrics
          </h2>
          <p className="text-xs text-[#A4A6AE]">
            Registered Express endpoints, authentication policies, average latency, and recent HTTP errors.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          loading={routesQuery.isFetching || metricsQuery.isFetching}
          onClick={() => {
            void routesQuery.refetch();
            void metricsQuery.refetch();
          }}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Metrics
        </Button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <div className="flex items-center justify-between text-xs text-[#A4A6AE]">
            <span>Registered Routes</span>
            <Webhook className="h-4 w-4 text-[#D6FF62]" />
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-[#D6FF62] tabular-nums">
            {routesData?.totalRoutes ?? 0}
          </p>
        </div>

        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <span className="text-xs text-[#A4A6AE]">Total Observed Requests</span>
          <p className="mt-3 font-mono text-2xl font-bold text-[#F5F5F2] tabular-nums">
            {metricsData?.totalRequests ?? 0}
          </p>
        </div>

        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <span className="text-xs text-[#A4A6AE]">4xx / 5xx Responses</span>
          <p className="mt-3 font-mono text-2xl font-bold text-[#B9A5FF] tabular-nums">
            {metricsData?.totalErrors ?? 0}
          </p>
        </div>

        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <span className="text-xs text-[#A4A6AE]">Error Rate</span>
          <p className="mt-3 font-mono text-2xl font-bold text-[#F5F5F2] tabular-nums">
            {metricsData?.errorRatePercent ?? 0}%
          </p>
        </div>
      </div>

      {/* Registered Endpoints Catalog */}
      <div className="rounded-2xl bg-[#181A20] vybe-border overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
          <h3 className="font-display text-sm font-bold text-[#F5F5F2]">
            Registered API Endpoints ({filteredRoutes.length})
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {['ALL', 'Health', 'Auth', 'Events', 'Bookings', 'Admin'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[#D6FF62] text-[#101114] font-semibold'
                    : 'bg-[#101114] text-[#A4A6AE] hover:text-[#F5F5F2]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="border-b border-white/[0.08] bg-[#20232B] uppercase tracking-wider text-[#A4A6AE]">
              <tr>
                <th className="px-5 py-3">Method</th>
                <th className="px-4 py-3">Endpoint</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Access Policy</th>
                <th className="px-5 py-3">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredRoutes.map((route) => (
                <tr key={`${route.method}-${route.path}`} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-3">
                    <Badge tone={METHOD_TONE[route.method] ?? 'neutral'}>{route.method}</Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-[#F5F5F2]">{route.path}</td>
                  <td className="px-4 py-3 text-[#A4A6AE]">{route.category}</td>
                  <td className="px-4 py-3">
                    {route.adminOnly ? (
                      <Badge tone="lavender">
                        <Shield className="h-3 w-3" />
                        Admin Only
                      </Badge>
                    ) : route.authRequired ? (
                      <Badge tone="default">
                        <Lock className="h-3 w-3" />
                        JWT Auth
                      </Badge>
                    ) : (
                      <Badge tone="neutral">
                        <Globe className="h-3 w-3" />
                        Public
                      </Badge>
                    )}
                  </td>
                  <td className="px-5 py-3 text-[#A4A6AE]">{route.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Endpoint Metrics & Recent Errors */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl bg-[#181A20] vybe-border overflow-hidden">
          <div className="border-b border-white/[0.08] px-5 py-4">
            <h3 className="font-display text-sm font-bold text-[#F5F5F2]">
              Live Endpoint Traffic &amp; Latency
            </h3>
          </div>
          {!metricsData || metricsData.endpoints.length === 0 ? (
            <p className="p-6 text-xs text-[#A4A6AE]">No traffic captured yet.</p>
          ) : (
            <div className="divide-y divide-white/[0.06] max-h-72 overflow-y-auto">
              {metricsData.endpoints.map((m) => (
                <div
                  key={`${m.method}-${m.path}`}
                  className="flex items-center justify-between px-5 py-3 text-xs"
                >
                  <div className="min-w-0 pr-3">
                    <span className="font-mono text-[#D6FF62] mr-2">{m.method}</span>
                    <span className="font-mono text-[#F5F5F2]">{m.path}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 font-mono text-[#A4A6AE] tabular-nums">
                    <span>{m.requestCount} req</span>
                    <span>{m.avgLatencyMs} ms</span>
                    <Badge tone={m.lastStatusCode >= 400 ? 'danger' : 'lime'}>
                      {m.lastStatusCode}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertCircle className="h-4 w-4 text-[#B9A5FF]" />
            <h3 className="font-display text-sm font-bold text-[#F5F5F2]">Recent API Errors</h3>
          </div>
          {!metricsData || metricsData.recentErrors.length === 0 ? (
            <p className="text-xs text-[#A4A6AE]">Zero 4xx/5xx API errors captured.</p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {metricsData.recentErrors.map((err) => (
                <div
                  key={err.id}
                  className="flex items-center justify-between rounded-xl bg-[#101114] vybe-border px-3.5 py-2.5 text-xs"
                >
                  <span className="font-mono text-[#F5F5F2] truncate pr-2">
                    {err.method} {err.path}
                  </span>
                  <Badge tone="danger">{err.statusCode}</Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
