import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  Compass,
  Cpu,
  Drama,
  MapPin,
  Mic2,
  Music,
  Palette,
  Search,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { classifyApiError } from '../api/client';
import { eventsApi } from '../api/events';
import { EventCard } from '../components/events/EventCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState, EventCardSkeleton } from '../components/ui/Feedback';
import { EVENT_CATEGORIES } from '../types';
import { formatCurrency, formatEventDate } from '../utils/format';

const CATEGORY_META: Record<
  string,
  { icon: React.ReactNode; subtitle: string }
> = {
  Music: {
    icon: <Music className="h-5 w-5 text-[#D6FF62]" />,
    subtitle: 'Live sets, orchestral nights & underground sound',
  },
  Technology: {
    icon: <Cpu className="h-5 w-5 text-[#B9A5FF]" />,
    subtitle: 'AI summits, engineering labs & product craft',
  },
  Sports: {
    icon: <Trophy className="h-5 w-5 text-[#D6FF62]" />,
    subtitle: 'Floodlight derbies, championship bouts & marathons',
  },
  Theatre: {
    icon: <Drama className="h-5 w-5 text-[#B9A5FF]" />,
    subtitle: 'Contemporary drama, movement & stagecraft',
  },
  Conferences: {
    icon: <Mic2 className="h-5 w-5 text-[#D6FF62]" />,
    subtitle: 'Executive forums, architecture & founder talks',
  },
  'Art and Culture': {
    icon: <Palette className="h-5 w-5 text-[#B9A5FF]" />,
    subtitle: 'After-hours galleries, light installations & 35mm film',
  },
};

export function HomePage() {
  const [heroSearch, setHeroSearch] = useState('');
  const navigate = useNavigate();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['events', 'home-upcoming'],
    queryFn: () =>
      eventsApi.list({
        upcomingOnly: true,
        sortBy: 'date',
        sortOrder: 'asc',
        limit: 9,
      }),
  });

  const errorInfo = isError ? classifyApiError(error) : null;

  const events = data?.events ?? [];
  const heroSpotlight = events[0];
  const featuredEvents = events.slice(0, 3);
  const upcomingEvents = events.slice(3, 9);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `/events?q=${encodeURIComponent(q)}` : '/events');
  };

  return (
    <div className="pb-20">
      {/* Editorial Hero Section */}
      <section className="relative overflow-hidden border-b border-white/[0.09]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7 space-y-7"
            >
              <div className="inline-flex items-center gap-2 rounded-full bg-[#181A20] vybe-border px-3.5 py-1.5 text-xs font-medium text-[#A4A6AE]">
                <Sparkles className="h-3.5 w-3.5 text-[#D6FF62]" />
                <span>Discover. Experience. Remember.</span>
              </div>

              <h1 className="font-display text-4xl font-extrabold leading-[1.05] text-[#F5F5F2] sm:text-5xl lg:text-6xl">
                Your next unforgettable experience starts here.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[#A4A6AE] sm:text-lg">
                VYBE curates standout concerts, technical summits, theatre premieres, and cultural
                nights—with instant, conflict-safe seat reservations.
              </p>

              {/* Prominent Search Bar */}
              <form
                onSubmit={handleHeroSearch}
                className="flex flex-col gap-3 rounded-2xl bg-[#181A20] vybe-border p-2.5 sm:flex-row sm:items-center shadow-card"
              >
                <div className="flex flex-1 items-center gap-3 px-3">
                  <Search className="h-4 w-4 text-[#A4A6AE] shrink-0" />
                  <input
                    type="text"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder="Search events, artists, or venues..."
                    aria-label="Search events"
                    className="w-full bg-transparent py-2 text-sm text-[#F5F5F2] placeholder:text-[#A4A6AE]/70 focus:outline-none"
                  />
                </div>
                <Button type="submit" variant="primary" size="md" className="shrink-0">
                  Search Events
                </Button>
              </form>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link to="/events">
                  <Button variant="secondary" size="lg">
                    Explore Events
                    <ArrowRight className="h-4 w-4 text-[#D6FF62]" />
                  </Button>
                </Link>
                <span className="text-xs text-[#A4A6AE]">
                  {data?.pagination.total ?? 16}+ curated upcoming experiences
                </span>
              </div>
            </motion.div>

            {/* Right Asymmetrical Editorial Visual */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-5"
            >
              {heroSpotlight ? (
                <Link
                  to={`/events/${heroSpotlight.id}`}
                  className="group relative block overflow-hidden rounded-3xl bg-[#20232B] vybe-border shadow-elevated"
                >
                  <div className="aspect-[4/5] w-full overflow-hidden">
                    <img
                      src={heroSpotlight.imageUrl}
                      alt={heroSpotlight.name}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-[#101114] via-[#101114]/35 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="lime">Spotlight</Badge>
                      <span className="font-mono text-xs text-[#F5F5F2]/80">
                        {heroSpotlight.eventCode}
                      </span>
                    </div>
                    <h2 className="mt-3 font-display text-2xl font-bold leading-tight text-[#F5F5F2] group-hover:text-[#D6FF62] transition-colors">
                      {heroSpotlight.name}
                    </h2>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#A4A6AE]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#B9A5FF]" />
                        {formatEventDate(heroSpotlight.eventDateTime)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#B9A5FF]" />
                        {heroSpotlight.venue}
                      </span>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-4">
                      <span className="font-mono text-lg font-semibold text-[#F5F5F2]">
                        {formatCurrency(heroSpotlight.ticketPrice)}
                      </span>
                      <span className="text-xs font-semibold text-[#D6FF62]">
                        Reserve seats →
                      </span>
                    </div>
                  </div>
                </Link>
              ) : (
                <div className="aspect-[4/5] rounded-3xl bg-[#181A20] vybe-border animate-pulse" />
              )}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Featured Events */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#B9A5FF]">
              Curated Selection
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#F5F5F2] sm:text-3xl">
              Featured Experiences
            </h2>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#D6FF62] hover:underline"
          >
            View all events
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8">
          {isLoading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              <EventCardSkeleton />
              <EventCardSkeleton />
              <EventCardSkeleton />
            </div>
          ) : isError && errorInfo ? (
            <EmptyState
              icon={<Compass className="h-6 w-6" />}
              title={errorInfo.title}
              description={errorInfo.message}
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <Button variant="primary" onClick={() => refetch()}>
                    Retry
                  </Button>
                  <Link to="/events">
                    <Button variant="secondary">Open Event Explorer</Button>
                  </Link>
                </div>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredEvents.map((ev) => (
                <EventCard key={ev.id} event={ev} featured />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Category Discovery */}
      <section id="categories" className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#D6FF62]">
            Browse by Vibe
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#F5F5F2] sm:text-3xl">
            Explore Categories
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {EVENT_CATEGORIES.map((category) => {
            const meta = CATEGORY_META[category];
            return (
              <Link
                key={category}
                to={`/events?category=${encodeURIComponent(category)}`}
                className="group flex items-start gap-4 rounded-2xl bg-[#181A20] vybe-border p-5 transition-all hover:bg-[#20232B] hover:border-white/20"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#20232B] vybe-border group-hover:border-[#D6FF62]/40 transition-colors">
                  {meta.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#F5F5F2] group-hover:text-[#D6FF62] transition-colors">
                      {category}
                    </h3>
                    <ArrowRight className="h-4 w-4 text-[#A4A6AE] transition-transform group-hover:translate-x-0.5 group-hover:text-[#D6FF62]" />
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#A4A6AE]">{meta.subtitle}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Upcoming Events */}
      {upcomingEvents.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[#B9A5FF]">
                On the Calendar
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#F5F5F2] sm:text-3xl">
                Upcoming Events
              </h2>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#D6FF62] hover:underline"
            >
              Browse full schedule
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {upcomingEvents.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
        </section>
      )}

      {/* Editorial CTA Section */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[#181A20] vybe-border p-8 sm:p-12 lg:p-14">
          <div className="max-w-2xl space-y-5">
            <Badge tone="lavender">Instant Seat Confirmation</Badge>
            <h2 className="font-display text-3xl font-extrabold text-[#F5F5F2] sm:text-4xl">
              Reserve your spot before the room fills up.
            </h2>
            <p className="text-base leading-relaxed text-[#A4A6AE]">
              Every VYBE pass is backed by real-time PostgreSQL seat inventory—so your tickets are
              guaranteed the moment you confirm.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/events">
                <Button variant="primary" size="lg">
                  Explore Upcoming Events
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="secondary" size="lg">
                  Create Free Account
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
