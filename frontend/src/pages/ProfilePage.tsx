import { useState } from 'react';
import { CalendarCheck2, Mail, ShieldCheck, Ticket, User as UserIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { authApi } from '../api/auth';
import { getApiErrorMessage } from '../api/client';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { formatEventDate } from '../utils/format';

export function ProfilePage() {
  const { user, stats, isAdmin } = useAuth();
  const [resending, setResending] = useState(false);

  if (!user) return null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 pb-20">
      <div className="border-b border-white/[0.09] pb-8">
        <p className="font-mono text-xs uppercase tracking-widest text-[#B9A5FF]">
          Account Overview
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-[#F5F5F2]">
          Your Profile
        </h1>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="md:col-span-2 rounded-3xl bg-[#181A20] vybe-border p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#20232B] vybe-border text-[#D6FF62]">
              <UserIcon className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#F5F5F2]">{user.name}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Badge tone={isAdmin ? 'lavender' : 'lime'}>
                  <ShieldCheck className="h-3 w-3" />
                  {user.role}
                </Badge>
                <Badge tone={user.emailVerified ? 'lime' : 'danger'}>
                  {user.emailVerified ? 'Email Verified' : 'Email Unverified'}
                </Badge>
                <span className="text-xs text-[#A4A6AE]">
                  Member since {formatEventDate(user.createdAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-white/[0.08] pt-6 sm:grid-cols-2">
            <div>
              <span className="text-xs uppercase tracking-wider text-[#A4A6AE]">Email</span>
              <p className="mt-1 flex items-center gap-2 text-sm font-medium text-[#F5F5F2]">
                <Mail className="h-4 w-4 text-[#A4A6AE]" />
                {user.email}
              </p>
            </div>
            <div>
              <span className="text-xs uppercase tracking-wider text-[#A4A6AE]">Account Type</span>
              <p className="mt-1 text-sm font-medium text-[#F5F5F2]">
                {isAdmin ? 'Platform Administrator' : 'Standard Member'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/bookings">
              <Button variant="primary" size="md">
                View My Bookings
              </Button>
            </Link>
            {!user.emailVerified && (
              <Button
                variant="secondary"
                size="md"
                loading={resending}
                onClick={async () => {
                  setResending(true);
                  try {
                    const res = await authApi.resendVerification(user.email);
                    toast.success(res.message);
                  } catch (error) {
                    toast.error(getApiErrorMessage(error));
                  } finally {
                    setResending(false);
                  }
                }}
              >
                Resend Verification Email
              </Button>
            )}
            {isAdmin && (
              <Link to="/admin/control-center">
                <Button variant="secondary" size="md">
                  Open Control Center
                </Button>
              </Link>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl bg-[#20232B] vybe-border p-5">
            <div className="flex items-center justify-between text-xs uppercase tracking-wider text-[#A4A6AE]">
              <span>Total Tickets Booked</span>
              <Ticket className="h-4 w-4 text-[#D6FF62]" />
            </div>
            <p className="mt-3 font-mono text-3xl font-bold text-[#F5F5F2] tabular-nums">
              {stats?.totalTicketsBooked ?? 0}
            </p>
          </div>

          <div className="rounded-2xl bg-[#20232B] vybe-border p-5">
            <div className="flex items-center justify-between text-xs uppercase tracking-wider text-[#A4A6AE]">
              <span>Upcoming Bookings</span>
              <CalendarCheck2 className="h-4 w-4 text-[#B9A5FF]" />
            </div>
            <p className="mt-3 font-mono text-3xl font-bold text-[#F5F5F2] tabular-nums">
              {stats?.upcomingBookings ?? 0}
            </p>
          </div>

          <div className="rounded-2xl bg-[#20232B] vybe-border p-5">
            <div className="flex items-center justify-between text-xs uppercase tracking-wider text-[#A4A6AE]">
              <span>Confirmed Orders</span>
            </div>
            <p className="mt-3 font-mono text-3xl font-bold text-[#F5F5F2] tabular-nums">
              {stats?.totalBookings ?? 0}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
