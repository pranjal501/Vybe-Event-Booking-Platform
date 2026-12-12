import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Search, Shield, UserCheck, UserX } from 'lucide-react';
import { toast } from 'sonner';
import { adminApi } from '../../api/admin';
import { getApiErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { AdminUserSummary, UserRole, UserStatus } from '../../types';
import { formatCurrency, formatEventDate } from '../../utils/format';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { EmptyState, Skeleton } from '../ui/Feedback';
import { Modal } from '../ui/Modal';

export function UsersModule() {
  const { user: currentAdmin } = useAuth();
  const queryClient = useQueryClient();

  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [verifiedFilter, setVerifiedFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [roleTarget, setRoleTarget] = useState<{ user: AdminUserSummary; nextRole: UserRole } | null>(
    null,
  );
  const [statusTarget, setStatusTarget] = useState<{
    user: AdminUserSummary;
    nextStatus: UserStatus;
  } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'users', q, roleFilter, verifiedFilter, statusFilter, page],
    queryFn: () =>
      adminApi.listUsers({
        q: q.trim() || undefined,
        role: roleFilter || undefined,
        emailVerified: verifiedFilter || undefined,
        status: statusFilter || undefined,
        page,
        limit: 15,
      }),
  });

  const { data: userDetail, isLoading: loadingDetail } = useQuery({
    queryKey: ['admin', 'user-detail', selectedUserId],
    queryFn: () => adminApi.getUser(selectedUserId!),
    enabled: Boolean(selectedUserId),
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: UserRole }) => adminApi.changeUserRole(id, role),
    onSuccess: async (updated) => {
      toast.success(`Updated ${updated.name} role to ${updated.role}`);
      setRoleTarget(null);
      await queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to update role')),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: UserStatus }) =>
      adminApi.changeUserStatus(id, status),
    onSuccess: async (updated) => {
      toast.success(
        `${updated.name} is now ${updated.status === 'SUSPENDED' ? 'suspended' : 'active'}`,
      );
      setStatusTarget(null);
      await queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, 'Failed to update account status')),
  });

  const users = data?.users ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A4A6AE]" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search name or email..."
            aria-label="Search users"
            className="h-10 w-full rounded-xl bg-[#181A20] vybe-border pl-9 pr-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by role"
          className="h-10 rounded-xl bg-[#181A20] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
        >
          <option value="">All Roles</option>
          <option value="USER">USER</option>
          <option value="ADMIN">ADMIN</option>
        </select>

        <select
          value={verifiedFilter}
          onChange={(e) => {
            setVerifiedFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by email verification"
          className="h-10 rounded-xl bg-[#181A20] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
        >
          <option value="">All Verification States</option>
          <option value="true">Verified</option>
          <option value="false">Unverified</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by account status"
          className="h-10 rounded-xl bg-[#181A20] vybe-border px-3 text-sm text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full rounded-2xl" />
      ) : users.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="No matching users"
          description="Try clearing or adjusting your user filters."
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl bg-[#181A20] vybe-border">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="border-b border-white/[0.08] bg-[#20232B] text-xs uppercase tracking-wider text-[#A4A6AE]">
                <tr>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Verification</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Bookings</th>
                  <th className="px-4 py-3.5">Registered</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {users.map((u) => {
                  const isSelf = currentAdmin?.id === u.id;
                  const nextRole: UserRole = u.role === 'ADMIN' ? 'USER' : 'ADMIN';
                  const nextStatus: UserStatus =
                    u.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';

                  return (
                    <tr key={u.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-[#F5F5F2]">
                          {u.name} {isSelf && <span className="text-xs text-[#B9A5FF]">(You)</span>}
                        </div>
                        <div className="text-xs text-[#A4A6AE]">{u.email}</div>
                        <div className="font-mono text-[10px] text-[#A4A6AE]/70">{u.id}</div>
                      </td>
                      <td className="px-4 py-4">
                        <Badge tone={u.role === 'ADMIN' ? 'lavender' : 'default'}>{u.role}</Badge>
                      </td>
                      <td className="px-4 py-4">
                        <Badge tone={u.emailVerified ? 'lime' : 'neutral'}>
                          {u.emailVerified ? 'Verified' : 'Unverified'}
                        </Badge>
                      </td>
                      <td className="px-4 py-4">
                        <Badge tone={u.status === 'ACTIVE' ? 'lime' : 'danger'}>{u.status}</Badge>
                      </td>
                      <td className="px-4 py-4 font-mono tabular-nums">{u.totalBookings}</td>
                      <td className="px-4 py-4 text-xs text-[#A4A6AE]">
                        {formatEventDate(u.createdAt)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Inspect ${u.email}`}
                            onClick={() => setSelectedUserId(u.id)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isSelf && u.role === 'ADMIN'}
                            onClick={() => setRoleTarget({ user: u, nextRole })}
                          >
                            <Shield className="h-3.5 w-3.5" />
                            {u.role === 'ADMIN' ? 'Make User' : 'Make Admin'}
                          </Button>
                          <Button
                            variant={u.status === 'SUSPENDED' ? 'secondary' : 'danger'}
                            size="sm"
                            disabled={isSelf}
                            onClick={() => setStatusTarget({ user: u, nextStatus })}
                          >
                            {u.status === 'SUSPENDED' ? (
                              <>
                                <UserCheck className="h-3.5 w-3.5" />
                                Reactivate
                              </>
                            ) : (
                              <>
                                <UserX className="h-3.5 w-3.5" />
                                Suspend
                              </>
                            )}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-[#A4A6AE]">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} users)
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

      {/* User Details & Booking History Modal */}
      <Modal
        open={Boolean(selectedUserId)}
        onClose={() => setSelectedUserId(null)}
        title="User Account Details"
        maxWidthClass="max-w-2xl"
      >
        {loadingDetail || !userDetail ? (
          <Skeleton className="h-48 w-full" />
        ) : (
          <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-1">
            <div className="rounded-xl bg-[#181A20] vybe-border p-4 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div>
                <span className="text-[#A4A6AE]">Name</span>
                <p className="mt-0.5 text-sm font-semibold text-[#F5F5F2]">
                  {userDetail.user.name}
                </p>
              </div>
              <div>
                <span className="text-[#A4A6AE]">Email</span>
                <p className="mt-0.5 text-sm text-[#F5F5F2]">{userDetail.user.email}</p>
              </div>
              <div>
                <span className="text-[#A4A6AE]">User ID</span>
                <p className="mt-0.5 font-mono text-[#B9A5FF]">{userDetail.user.id}</p>
              </div>
              <div>
                <span className="text-[#A4A6AE]">Verification / Status</span>
                <div className="mt-1 flex gap-2">
                  <Badge tone={userDetail.user.emailVerified ? 'lime' : 'neutral'}>
                    {userDetail.user.emailVerified ? 'Verified' : 'Unverified'}
                  </Badge>
                  <Badge tone={userDetail.user.status === 'ACTIVE' ? 'lime' : 'danger'}>
                    {userDetail.user.status}
                  </Badge>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-display text-sm font-bold text-[#F5F5F2] mb-2">
                Booking History ({userDetail.bookings.length})
              </h3>
              {userDetail.bookings.length === 0 ? (
                <p className="text-xs text-[#A4A6AE]">This user has no bookings yet.</p>
              ) : (
                <div className="space-y-2">
                  {userDetail.bookings.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between rounded-xl bg-[#181A20] vybe-border px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#F5F5F2]">
                          {b.event?.name ?? b.eventId}
                        </p>
                        <p className="font-mono text-[#A4A6AE]">
                          {b.tickets} ticket(s) · {formatEventDate(b.bookedAt)}
                        </p>
                      </div>
                      <div className="text-right space-y-1">
                        <p className="font-mono font-semibold text-[#F5F5F2]">
                          {formatCurrency(b.totalPrice)}
                        </p>
                        <Badge tone={b.status === 'CONFIRMED' ? 'lime' : 'danger'}>
                          {b.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Role Change Confirmation Modal */}
      <Modal
        open={Boolean(roleTarget)}
        onClose={() => setRoleTarget(null)}
        title="Confirm role change"
        description="Role modifications are immediately enforced and recorded in the audit log."
      >
        {roleTarget && (
          <div className="space-y-4">
            <p className="text-sm text-[#A4A6AE]">
              Change <span className="font-semibold text-[#F5F5F2]">{roleTarget.user.email}</span>{' '}
              from <span className="font-mono">{roleTarget.user.role}</span> to{' '}
              <span className="font-mono text-[#D6FF62]">{roleTarget.nextRole}</span>?
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setRoleTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                loading={roleMutation.isPending}
                onClick={() =>
                  roleMutation.mutate({ id: roleTarget.user.id, role: roleTarget.nextRole })
                }
              >
                Confirm Change
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Suspend/Reactivate Confirmation Modal */}
      <Modal
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        title={
          statusTarget?.nextStatus === 'SUSPENDED'
            ? 'Suspend user account?'
            : 'Reactivate user account?'
        }
        description="Suspended accounts cannot sign in or book tickets until reactivated."
      >
        {statusTarget && (
          <div className="space-y-4">
            <p className="text-sm text-[#A4A6AE]">
              Apply status <span className="font-mono text-[#F5F5F2]">{statusTarget.nextStatus}</span>{' '}
              to <span className="font-semibold text-[#F5F5F2]">{statusTarget.user.email}</span>?
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setStatusTarget(null)}>
                Cancel
              </Button>
              <Button
                variant={statusTarget.nextStatus === 'SUSPENDED' ? 'danger' : 'primary'}
                loading={statusMutation.isPending}
                onClick={() =>
                  statusMutation.mutate({
                    id: statusTarget.user.id,
                    status: statusTarget.nextStatus,
                  })
                }
              >
                Confirm
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
