import { Link } from 'react-router-dom';
import { EVENT_CATEGORIES } from '../../types';
import { VybeLogo } from '../ui/VybeLogo';

export function Footer() {
  return (
    <footer className="border-t border-white/[0.09] bg-[#101114]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <VybeLogo compact />
            <p className="text-sm font-medium text-[#D6FF62] tracking-wide">
              Discover. Experience. Remember.
            </p>
            <p className="max-w-sm text-sm leading-relaxed text-[#A4A6AE]">
              Curated live music, technology summits, theatre, sports, and cultural nights—backed by
              instant verified seat reservations.
            </p>
          </div>

          <div>
            <h3 className="font-display text-xs font-semibold uppercase tracking-widest text-[#A4A6AE]">
              Categories
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {EVENT_CATEGORIES.map((category) => (
                <li key={category}>
                  <Link
                    to={`/events?category=${encodeURIComponent(category)}`}
                    className="text-[#F5F5F2]/80 hover:text-[#D6FF62] transition-colors"
                  >
                    {category}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-xs font-semibold uppercase tracking-widest text-[#A4A6AE]">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/events" className="text-[#F5F5F2]/80 hover:text-[#D6FF62] transition-colors">
                  Explore Events
                </Link>
              </li>
              <li>
                <Link to="/bookings" className="text-[#F5F5F2]/80 hover:text-[#D6FF62] transition-colors">
                  My Bookings
                </Link>
              </li>
              <li>
                <Link to="/profile" className="text-[#F5F5F2]/80 hover:text-[#D6FF62] transition-colors">
                  Account Profile
                </Link>
              </li>
              <li>
                <Link to="/login" className="text-[#F5F5F2]/80 hover:text-[#D6FF62] transition-colors">
                  Sign in
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/[0.09] pt-8 text-xs text-[#A4A6AE] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} VYBE Ticketing Platform. All rights reserved.</p>
          <p className="font-mono">Transactional Seat Engine · PostgreSQL ACID</p>
        </div>
      </div>
    </footer>
  );
}
