import { useQuery } from '@tanstack/react-query';
import { Activity, AlertTriangle, Clock, Database, RefreshCw, Server } from 'lucide-react';
import { adminApi } from '../../api/admin';
import { formatDateTimeFull } from '../../utils/format';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Feedback';

function formatUptime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${hrs}h ${mins}m ${secs}s`;
}

export function SystemHealthModule() {
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['admin', 'system-health'],
    queryFn: () => adminApi.getSystemHealth(),
  });

  if (isLoading || !data) {
    return <Skeleton className="h-72 w-full rounded-2xl" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-[#F5F5F2]">
            System Health &amp; Live Activity
          </h2>
          <p className="text-xs text-[#A4A6AE]">
            Real-time runtime diagnostics without exposing credentials or secrets.
          </p>
        </div>
        <Button variant="secondary" size="sm" loading={isFetching} onClick={() => refetch()}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <div className="flex items-center justify-between text-xs text-[#A4A6AE]">
            <span>Backend API</span>
            <Server className="h-4 w-4 text-[#D6FF62]" />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Badge tone="lime">{data.apiStatus.toUpperCase()}</Badge>
            <span className="font-mono text-xs text-[#A4A6AE]">v{data.version}</span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <div className="flex items-center justify-between text-xs text-[#A4A6AE]">
            <span>PostgreSQL</span>
            <Database className="h-4 w-4 text-[#B9A5FF]" />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Badge tone={data.database.status === 'connected' ? 'lime' : 'danger'}>
              {data.database.status}
            </Badge>
            <span className="font-mono text-xs text-[#A4A6AE]">
              {data.database.latencyMs} ms
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <div className="flex items-center justify-between text-xs text-[#A4A6AE]">
            <span>Server Uptime</span>
            <Clock className="h-4 w-4 text-[#D6FF62]" />
          </div>
          <p className="mt-3 font-mono text-lg font-bold text-[#F5F5F2]">
            {formatUptime(data.uptimeSeconds)}
          </p>
        </div>

        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <div className="flex items-center justify-between text-xs text-[#A4A6AE]">
            <span>Environment</span>
          </div>
          <div className="mt-3 space-y-1 font-mono text-xs text-[#F5F5F2]">
            <div>
              {data.environment.nodeEnv} · {data.environment.nodeVersion}
            </div>
            <div className="text-[#A4A6AE]">
              Mail: {data.environment.emailProvider} ({data.environment.smtpConfigured ? 'ready' : 'dev/off'})
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-[#181A20] vybe-border px-5 py-3 text-xs text-[#A4A6AE] flex flex-wrap items-center justify-between gap-2">
        <span>Server Time: {formatDateTimeFull(data.serverTime)}</span>
        <span className="font-mono">API Port: {data.environment.port}</span>
      </div>

      {/* Activity & Recent Errors */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="h-4 w-4 text-[#D6FF62]" />
            <h3 className="font-display text-sm font-bold text-[#F5F5F2]">
              Recent Platform Activity
            </h3>
          </div>
          {data.recentActivity.length === 0 ? (
            <p className="text-xs text-[#A4A6AE]">No recent activity recorded.</p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {data.recentActivity.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-[#20232B] vybe-border px-3.5 py-2.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="lavender">{item.type}</Badge>
                    <span className="font-mono text-[10px] text-[#A4A6AE]">
                      {new Date(item.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-[#F5F5F2]">{item.summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="h-4 w-4 text-amber-300" />
            <h3 className="font-display text-sm font-bold text-[#F5F5F2]">
              Recent Operational Errors
            </h3>
          </div>
          {data.recentErrors.length === 0 ? (
            <p className="rounded-xl bg-[#20232B] vybe-border p-4 text-xs text-[#A4A6AE]">
              Zero server-side operational errors recorded in the current runtime buffer.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {data.recentErrors.map((err) => (
                <div
                  key={err.id}
                  className="rounded-xl bg-red-500/10 border border-red-500/25 px-3.5 py-2.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-red-300">
                      {err.statusCode} · {err.code}
                    </span>
                    <span className="font-mono text-[10px] text-[#A4A6AE]">
                      {err.method} {err.path}
                    </span>
                  </div>
                  <p className="text-[#F5F5F2]/90">{err.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
