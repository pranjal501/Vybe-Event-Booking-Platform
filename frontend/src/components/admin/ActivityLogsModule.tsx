import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList, Search } from 'lucide-react';
import { adminApi } from '../../api/admin';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { EmptyState, Skeleton } from '../ui/Feedback';

const ACTION_TYPES = [
  'EVENT_CREATED',
  'EVENT_UPDATED',
  'EVENT_DELETED',
  'SEATS_ADDED',
  'USER_ROLE_CHANGED',
  'USER_SUSPENDED',
  'USER_REACTIVATED',
];

export function ActivityLogsModule() {
  const [q, setQ] = useState('');
  const [actionType, setActionType] = useState('');
  const [targetEntity, setTargetEntity] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'activity-logs', q, actionType, targetEntity, page],
    queryFn: () =>
      adminApi.listActivityLogs({
        q: q.trim() || undefined,
        actionType: actionType || undefined,
        targetEntity: targetEntity || undefined,
        page,
        limit: 20,
      }),
  });

  const logs = data?.logs ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A4A6AE]" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search target ID, admin, or action..."
            aria-label="Search audit logs"
            className="h-10 w-full rounded-xl bg-[#181A20] vybe-border pl-9 pr-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
          />
        </div>

        <select
          value={actionType}
          onChange={(e) => {
            setActionType(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by action type"
          className="h-10 rounded-xl bg-[#181A20] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
        >
          <option value="">All Action Types</option>
          {ACTION_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>

        <select
          value={targetEntity}
          onChange={(e) => {
            setTargetEntity(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by target entity"
          className="h-10 rounded-xl bg-[#181A20] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
        >
          <option value="">All Target Entities</option>
          <option value="Event">Event</option>
          <option value="User">User</option>
          <option value="Booking">Booking</option>
        </select>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full rounded-2xl" />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="No audit log entries"
          description="Administrative actions are recorded automatically as events or accounts change."
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl bg-[#181A20] vybe-border">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="border-b border-white/[0.08] bg-[#20232B] text-xs uppercase tracking-wider text-[#A4A6AE]">
                <tr>
                  <th className="px-5 py-3.5">Timestamp</th>
                  <th className="px-4 py-3.5">Administrator</th>
                  <th className="px-4 py-3.5">Action</th>
                  <th className="px-4 py-3.5">Target</th>
                  <th className="px-5 py-3.5">Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-mono text-xs text-[#A4A6AE]">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-[#F5F5F2]">{log.adminUser.name}</div>
                      <div className="text-xs text-[#A4A6AE]">{log.adminUser.email}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone="lavender">{log.actionType}</Badge>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="font-semibold text-[#F5F5F2]">{log.targetEntity}</span>
                      <div className="font-mono text-[11px] text-[#A4A6AE]">
                        {log.targetEntityId}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#A4A6AE]">
                      {log.metadata ? JSON.stringify(log.metadata) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-[#A4A6AE]">
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
