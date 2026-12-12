import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { CalendarDays, LayoutDashboard, LogOut, Menu, Ticket, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { VybeLogo } from '../ui/VybeLogo';
import { Button } from '../ui/Button';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-[#D6FF62]' : 'text-[#A4A6AE] hover:text-[#F5F5F2]'
    }`;

  return (
    <header className="sticky top-0 z-40 vybe-glass border-b border-white/[0.09]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            to="/"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6FF62] rounded-lg"
            aria-label="VYBE Home"
          >
            <VybeLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
            <NavLink to="/events" className={navLinkClass}>
              Explore
            </NavLink>
            <Link
              to="/#categories"
              className="text-sm font-medium text-[#A4A6AE] hover:text-[#F5F5F2] transition-colors"
            >
              Categories
            </Link>
            {isAuthenticated && (
              <NavLink to="/bookings" className={navLinkClass}>
                My Bookings
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin/control-center" className={navLinkClass}>
                <span className="inline-flex items-center gap-1.5">
                  <LayoutDashboard className="h-3.5 w-3.5 text-[#B9A5FF]" />
                  Control Center
                </span>
              </NavLink>
            )}
          </nav>
        </div>

        <div className="hidden md:flex items-center gap-3">
          {isAuthenticated && user ? (
            <>
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 rounded-xl bg-[#181A20] vybe-border px-3 py-2 text-sm text-[#F5F5F2] hover:bg-[#20232B] transition-colors"
              >
                <UserIcon className="h-4 w-4 text-[#B9A5FF]" />
                <span className="max-w-[140px] truncate">{user.name}</span>
                {isAdmin && (
                  <span className="rounded-md bg-[#B9A5FF]/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#B9A5FF]">
                    ADMIN
                  </span>
                )}
              </Link>
              <Button variant="ghost" size="sm" onClick={handleLogout} aria-label="Sign out">
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Get started
                </Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          className="md:hidden rounded-xl p-2 text-[#F5F5F2] hover:bg-white/10 transition-colors"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-white/[0.09] bg-[#101114] px-4 py-4 space-y-3">
          <div className="flex flex-col space-y-1">
            <Link
              to="/events"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#F5F5F2] hover:bg-white/5"
            >
              <CalendarDays className="h-4 w-4 text-[#D6FF62]" />
              Explore Events
            </Link>
            <Link
              to="/#categories"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#A4A6AE] hover:bg-white/5"
            >
              Categories
            </Link>
            {isAuthenticated && (
              <>
                <Link
                  to="/bookings"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#F5F5F2] hover:bg-white/5"
                >
                  <Ticket className="h-4 w-4 text-[#D6FF62]" />
                  My Bookings
                </Link>
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#F5F5F2] hover:bg-white/5"
                >
                  <UserIcon className="h-4 w-4 text-[#B9A5FF]" />
                  Profile ({user?.name})
                </Link>
              </>
            )}
            {isAdmin && (
              <Link
                to="/admin/control-center"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[#B9A5FF] hover:bg-white/5"
              >
                <LayoutDashboard className="h-4 w-4" />
                Control Center
              </Link>
            )}
          </div>

          <div className="pt-3 border-t border-white/[0.09] flex flex-col gap-2">
            {isAuthenticated ? (
              <Button variant="secondary" onClick={handleLogout} className="w-full">
                Sign out
              </Button>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="secondary" className="w-full">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" className="w-full">
                    Create account
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
