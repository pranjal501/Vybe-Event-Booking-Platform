import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Database, Layers, RefreshCw, ShieldAlert } from 'lucide-react';
import { adminApi } from '../../api/admin';
import { formatDateTimeFull } from '../../utils/format';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Skeleton } from '../ui/Feedback';

export function DatabaseManagementModule() {
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['admin', 'database-health'],
    queryFn: () => adminApi.getDatabaseHealth(),
  });

  if (isLoading || !data) {
    return <Skeleton className="h-72 w-full rounded-2xl" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#F5F5F2]">
            PostgreSQL Database Management
          </h2>
          <p className="text-xs text-[#A4A6AE]">
            Connection health, live table record counts, and Prisma migration history without exposing credentials.
          </p>
        </div>
        <Button variant="secondary" size="sm" loading={isFetching} onClick={() => refetch()}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Health
        </Button>
      </div>

      {/* Top Health KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <div className="flex items-center justify-between text-xs text-[#A4A6AE]">
            <span>Connection Status</span>
            <Database className="h-4 w-4 text-[#D6FF62]" />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Badge tone={data.status === 'connected' ? 'lime' : 'danger'}>
              {data.status.toUpperCase()}
            </Badge>
            <span className="font-mono text-xs text-[#A4A6AE]">{data.engine}</span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <span className="text-xs text-[#A4A6AE]">Database Name</span>
          <p className="mt-3 font-mono text-lg font-bold text-[#F5F5F2]">{data.databaseName}</p>
        </div>

        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <span className="text-xs text-[#A4A6AE]">Query Latency</span>
          <p className="mt-3 font-mono text-lg font-bold text-[#B9A5FF] tabular-nums">
            {data.latencyMs} ms
          </p>
        </div>

        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <div className="flex items-center justify-between text-xs text-[#A4A6AE]">
            <span>Migration Status</span>
            <Layers className="h-4 w-4 text-[#D6FF62]" />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Badge tone={data.migrations.hasPending ? 'danger' : 'lime'}>
              {data.migrations.hasPending ? 'Pending' : 'Up to date'}
            </Badge>
            <span className="font-mono text-xs text-[#A4A6AE]">
              {data.migrations.totalApplied} applied
            </span>
          </div>
        </div>
      </div>

      {/* Table Record Counts */}
      <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
        <h3 className="font-display text-sm font-bold text-[#F5F5F2] mb-4">
          Live Table Record Counts
        </h3>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
          {[
            { label: 'users', count: data.tableCounts.users, color: 'text-[#F5F5F2]' },
            { label: 'events', count: data.tableCounts.events, color: 'text-[#D6FF62]' },
            { label: 'bookings', count: data.tableCounts.bookings, color: 'text-[#B9A5FF]' },
            { label: 'audit_logs', count: data.tableCounts.auditLogs, color: 'text-[#F5F5F2]' },
          ].map((tbl) => (
            <div key={tbl.label} className="rounded-xl bg-[#101114] vybe-border p-4">
              <span className="font-mono text-xs text-[#A4A6AE]">{tbl.label}</span>
              <p className={`mt-2 font-mono text-2xl font-bold tabular-nums ${tbl.color}`}>
                {tbl.count}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Migrations Table */}
        <div className="rounded-2xl bg-[#181A20] vybe-border overflow-hidden">
          <div className="border-b border-white/[0.08] px-5 py-4 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#F5F5F2]">
              Prisma Migration History
            </h3>
            <span className="font-mono text-xs text-[#A4A6AE]">
              Checked {formatDateTimeFull(data.checkedAt)}
            </span>
          </div>
          {data.migrations.history.length === 0 ? (
            <p className="p-6 text-xs text-[#A4A6AE]">No migration records available.</p>
          ) : (
            <div className="divide-y divide-white/[0.06] max-h-80 overflow-y-auto">
              {data.migrations.history.map((m) => (
                <div key={m.name} className="flex items-center justify-between px-5 py-3 text-xs">
                  <div className="min-w-0 pr-3">
                    <p className="font-mono text-[#F5F5F2] truncate">{m.name}</p>
                    <p className="text-[11px] text-[#A4A6AE] mt-0.5">
                      {m.finishedAt ? formatDateTimeFull(m.finishedAt) : 'In progress'} ·{' '}
                      {m.appliedStepsCount} step(s)
                    </p>
                  </div>
                  <Badge tone={m.status === 'applied' ? 'lime' : 'danger'}>
                    <CheckCircle2 className="h-3 w-3" />
                    {m.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Database / Server Errors */}
        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <div className="flex items-center gap-2 mb-4">
            <ShieldAlert className="h-4 w-4 text-[#B9A5FF]" />
            <h3 className="font-display text-sm font-bold text-[#F5F5F2]">
              Recent Database &amp; 5xx Errors
            </h3>
          </div>
          {data.recentErrors.length === 0 ? (
            <p className="text-xs text-[#A4A6AE]">
              No database or internal server errors recorded in this session.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {data.recentErrors.map((err) => (
                <div key={err.id} className="rounded-xl bg-[#101114] vybe-border p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-red-300">
                      {err.statusCode} · {err.code}
                    </span>
                    <span className="font-mono text-[10px] text-[#A4A6AE]">
                      {formatDateTimeFull(err.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1 text-[#F5F5F2]">{err.message}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#A4A6AE]">
                    {err.method} {err.path}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
