import { ArrowUpRight, Calendar, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { VybeEvent } from '../../types';
import { formatCurrency, formatEventDate, formatEventTime, isEventStarted } from '../../utils/format';
import { Badge } from '../ui/Badge';

interface EventCardProps {
  event: VybeEvent;
  featured?: boolean;
}

export function EventCard({ event, featured = false }: EventCardProps) {
  const soldOut = event.availableSeats === 0;
  const started = isEventStarted(event.eventDateTime);
  const lowSeats = !soldOut && !started && event.availableSeats <= 25;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-[#20232B] vybe-border transition-all duration-300 hover:-translate-y-1 hover:border-white/20 shadow-card">
      <Link to={`/events/${event.id}`} className="relative block overflow-hidden">
        <div className={`w-full overflow-hidden bg-[#181A20] ${featured ? 'aspect-[16/10]' : 'aspect-[16/10]'}`}>
          <img
            src={event.imageUrl}
            alt={event.name}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#20232B] via-transparent to-black/25 opacity-80" />

        <div className="absolute left-3.5 top-3.5 flex flex-wrap gap-2">
          <Badge tone="lavender" className="backdrop-blur-md bg-[#101114]/75">
            {event.category}
          </Badge>
        </div>

        <div className="absolute right-3.5 top-3.5">
          {started ? (
            <Badge tone="neutral" className="backdrop-blur-md bg-[#101114]/80">
              Ended
            </Badge>
          ) : soldOut ? (
            <Badge tone="danger" className="backdrop-blur-md bg-[#101114]/80">
              Sold Out
            </Badge>
          ) : lowSeats ? (
            <Badge tone="lime" className="backdrop-blur-md bg-[#101114]/80">
              {event.availableSeats} left
            </Badge>
          ) : (
            <Badge tone="default" className="backdrop-blur-md bg-[#101114]/80">
              {event.availableSeats} seats
            </Badge>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#A4A6AE]">
            <Calendar className="h-3.5 w-3.5 text-[#D6FF62] shrink-0" />
            <span>
              {formatEventDate(event.eventDateTime)} · {formatEventTime(event.eventDateTime)}
            </span>
          </div>

          <Link to={`/events/${event.id}`}>
            <h3 className="mt-2.5 font-display text-lg font-bold leading-snug text-[#F5F5F2] group-hover:text-[#D6FF62] transition-colors line-clamp-2">
              {event.name}
            </h3>
          </Link>

          <p className="mt-2 flex items-center gap-1.5 text-sm text-[#A4A6AE] line-clamp-1">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#A4A6AE]" />
            <span className="truncate">{event.venue}</span>
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-4">
          <div>
            <span className="block text-[11px] uppercase tracking-wider text-[#A4A6AE]">
              From
            </span>
            <span className="font-mono text-base font-semibold text-[#F5F5F2] tabular-nums">
              {formatCurrency(event.ticketPrice)}
            </span>
          </div>

          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#181A20] vybe-border px-3.5 py-2 text-xs font-semibold text-[#F5F5F2] transition-colors group-hover:bg-[#D6FF62] group-hover:text-[#101114] group-hover:border-[#D6FF62]"
          >
            View Details
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
