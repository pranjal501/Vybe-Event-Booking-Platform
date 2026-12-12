import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDownUp,
  Calendar,
  Compass,
  Filter,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { classifyApiError } from '../api/client';
import { eventsApi } from '../api/events';
import { EventCard } from '../components/events/EventCard';
import { Button } from '../components/ui/Button';
import { EmptyState, EventCardSkeleton } from '../components/ui/Feedback';
import { EVENT_CATEGORIES } from '../types';

export function EventsExplorerPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get('q') ?? '');
  const [name, setName] = useState(searchParams.get('name') ?? '');
  const [venue, setVenue] = useState(searchParams.get('venue') ?? '');
  const [category, setCategory] = useState(searchParams.get('category') ?? '');
  const [startDate, setStartDate] = useState(searchParams.get('startDate') ?? '');
  const [endDate, setEndDate] = useState(searchParams.get('endDate') ?? '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') ?? '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') ?? '');
  const [sortBy, setSortBy] = useState<'date' | 'price'>(
    (searchParams.get('sortBy') as 'date' | 'price') || 'date',
  );
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>(
    (searchParams.get('sortOrder') as 'asc' | 'desc') || 'asc',
  );
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  useEffect(() => {
    const paramCat = searchParams.get('category') ?? '';
    const paramQ = searchParams.get('q') ?? '';
    setCategory(paramCat);
    setQ(paramQ);
  }, [searchParams]);

  const queryFilters = {
    q: q.trim() || undefined,
    name: name.trim() || undefined,
    venue: venue.trim() || undefined,
    category: category || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    minPrice: minPrice || undefined,
    maxPrice: maxPrice || undefined,
    sortBy,
    sortOrder,
    upcomingOnly: true,
    page,
    limit: 9,
  };

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['events', 'explorer', queryFilters],
    queryFn: () => eventsApi.list(queryFilters),
    placeholderData: (previous) => previous,
  });

  const errorInfo = isError ? classifyApiError(error) : null;

  const handleClearFilters = () => {
    setQ('');
    setName('');
    setVenue('');
    setCategory('');
    setStartDate('');
    setEndDate('');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('date');
    setSortOrder('asc');
    setPage(1);
    setSearchParams({});
  };

  const hasActiveFilters = Boolean(
    q || name || venue || category || startDate || endDate || minPrice || maxPrice,
  );

  const events = data?.events ?? [];
  const pagination = data?.pagination;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-white/[0.09] pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#D6FF62]">
            Event Explorer
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-[#F5F5F2] sm:text-4xl">
            Discover Upcoming Experiences
          </h1>
          <p className="mt-2 text-sm text-[#A4A6AE]">
            Search by event name, venue, category, date window, or ticket price—powered live by
            PostgreSQL queries.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {pagination && (
            <span className="font-mono text-xs text-[#A4A6AE]">
              {pagination.total} event{pagination.total === 1 ? '' : 's'} found
            </span>
          )}
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={handleClearFilters}>
              <X className="h-4 w-4" />
              Clear filters
            </Button>
          )}
        </div>
      </div>

      {/* Category Pills */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setCategory('');
            setPage(1);
          }}
          className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
            category === ''
              ? 'bg-[#D6FF62] text-[#101114] font-semibold'
              : 'bg-[#181A20] text-[#A4A6AE] vybe-border hover:text-[#F5F5F2]'
          }`}
        >
          All Categories
        </button>
        {EVENT_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setCategory(cat);
              setPage(1);
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              category === cat
                ? 'bg-[#D6FF62] text-[#101114] font-semibold'
                : 'bg-[#181A20] text-[#A4A6AE] vybe-border hover:text-[#F5F5F2]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Filter Panel */}
      <div className="mt-6 rounded-2xl bg-[#181A20] vybe-border p-4 sm:p-5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A4A6AE] mb-4">
          <Filter className="h-3.5 w-3.5 text-[#B9A5FF]" />
          <span>Search & Filters</span>
          {isFetching && !isLoading && (
            <span className="ml-auto font-mono text-[11px] text-[#D6FF62]">Updating...</span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A4A6AE]" />
            <input
              type="text"
              value={name || q}
              onChange={(e) => {
                setName(e.target.value);
                setQ('');
                setPage(1);
              }}
              placeholder="Event name or keyword..."
              aria-label="Filter by event name"
              className="h-10 w-full rounded-xl bg-[#101114] vybe-border pl-9 pr-3 text-sm text-[#F5F5F2] placeholder:text-[#A4A6AE]/60 focus:border-[#D6FF62] focus:outline-none"
            />
          </div>

          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A4A6AE]" />
            <input
              type="text"
              value={venue}
              onChange={(e) => {
                setVenue(e.target.value);
                setPage(1);
              }}
              placeholder="Venue or city..."
              aria-label="Filter by venue"
              className="h-10 w-full rounded-xl bg-[#101114] vybe-border pl-9 pr-3 text-sm text-[#F5F5F2] placeholder:text-[#A4A6AE]/60 focus:border-[#D6FF62] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A4A6AE]" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                aria-label="Start date"
                className="h-10 w-full rounded-xl bg-[#101114] vybe-border pl-8 pr-2 text-xs text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
              />
            </div>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              aria-label="End date"
              className="h-10 w-full rounded-xl bg-[#101114] vybe-border px-2.5 text-xs text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="0"
              step="1"
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Min $"
              aria-label="Minimum price"
              className="h-10 w-full rounded-xl bg-[#101114] vybe-border px-3 text-sm text-[#F5F5F2] placeholder:text-[#A4A6AE]/60 focus:border-[#D6FF62] focus:outline-none"
            />
            <input
              type="number"
              min="0"
              step="1"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Max $"
              aria-label="Maximum price"
              className="h-10 w-full rounded-xl bg-[#101114] vybe-border px-3 text-sm text-[#F5F5F2] placeholder:text-[#A4A6AE]/60 focus:border-[#D6FF62] focus:outline-none"
            />
          </div>
        </div>

        {/* Sort Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3">
          <div className="flex items-center gap-2 text-xs text-[#A4A6AE]">
            <ArrowDownUp className="h-3.5 w-3.5 text-[#D6FF62]" />
            <span>Sort by</span>
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [by, order] = e.target.value.split('-') as ['date' | 'price', 'asc' | 'desc'];
                setSortBy(by);
                setSortOrder(order);
                setPage(1);
              }}
              aria-label="Sort events"
              className="rounded-lg bg-[#101114] vybe-border px-2.5 py-1.5 text-xs text-[#F5F5F2] focus:border-[#D6FF62] focus:outline-none"
            >
              <option value="date-asc">Date: Soonest first</option>
              <option value="date-desc">Date: Latest first</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      <div className="mt-8">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <EventCardSkeleton key={i} />
            ))}
          </div>
        ) : isError && errorInfo ? (
          <EmptyState
            icon={<Compass className="h-6 w-6" />}
            title={errorInfo.title}
            description={errorInfo.message}
            action={
              <Button variant="secondary" onClick={() => refetch()}>
                Try Again
              </Button>
            }
          />
        ) : events.length === 0 ? (
          <EmptyState
            icon={<Search className="h-6 w-6" />}
            title="No matching events found"
            description="Try adjusting your date window, price bounds, or search keywords."
            action={
              <Button variant="primary" onClick={handleClearFilters}>
                Reset All Filters
              </Button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>

            {pagination && pagination.totalPages > 1 && (
              <div className="mt-10 flex items-center justify-between border-t border-white/[0.09] pt-6">
                <p className="text-xs text-[#A4A6AE]">
                  Page <span className="font-mono text-[#F5F5F2]">{pagination.page}</span> of{' '}
                  <span className="font-mono text-[#F5F5F2]">{pagination.totalPages}</span>
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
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
    </div>
  );
}
