import { AdminAnalyticsRange, AdminAnalyticsResponse } from '../../types';
import { formatCurrency } from '../../utils/format';
import { Badge } from '../ui/Badge';
import { HorizontalDistributionChart, RevenueLineSummary } from './AdminCharts';

export function AnalyticsModule({
  analytics,
  range,
  onRangeChange,
}: {
  analytics: AdminAnalyticsResponse;
  range: AdminAnalyticsRange;
  onRangeChange: (next: AdminAnalyticsRange) => void;
}) {
  const { overview, charts } = analytics;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#F5F5F2]">
            Financial &amp; Conversion Analytics
          </h2>
          <p className="text-xs text-[#A4A6AE]">
            Computed exclusively from confirmed PostgreSQL bookings using exact decimal math.
          </p>
        </div>

        <div className="flex gap-1.5 rounded-xl bg-[#181A20] vybe-border p-1">
          {(['7d', '30d', '90d', 'all'] as AdminAnalyticsRange[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => onRangeChange(r)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                range === r
                  ? 'bg-[#D6FF62] text-[#101114] font-semibold'
                  : 'text-[#A4A6AE] hover:text-[#F5F5F2]'
              }`}
            >
              {r === 'all' ? 'All Time' : `Last ${r}`}
            </button>
          ))}
        </div>
      </div>

      {/* Financial KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-[#20232B] vybe-border p-5">
          <span className="text-xs text-[#A4A6AE]">Confirmed Revenue</span>
          <p className="mt-2 font-mono text-2xl font-bold text-[#D6FF62] tabular-nums">
            {formatCurrency(overview.confirmedRevenue)}
          </p>
        </div>
        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <span className="text-xs text-[#A4A6AE]">Average Booking Value</span>
          <p className="mt-2 font-mono text-2xl font-bold text-[#F5F5F2] tabular-nums">
            {formatCurrency(overview.averageBookingValue)}
          </p>
        </div>
        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <span className="text-xs text-[#A4A6AE]">Tickets Sold</span>
          <p className="mt-2 font-mono text-2xl font-bold text-[#B9A5FF] tabular-nums">
            {overview.totalTicketsSold}
          </p>
        </div>
        <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
          <span className="text-xs text-[#A4A6AE]">Confirmation Retention</span>
          <p className="mt-2 font-mono text-2xl font-bold text-[#F5F5F2] tabular-nums">
            {overview.confirmationRate}%
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <RevenueLineSummary items={charts.revenueOverTime} />
        <HorizontalDistributionChart
          title="Revenue by Category"
          subtitle="Confirmed revenue across VYBE categories"
          rows={charts.eventCategoryDistribution.map((c) => ({
            label: c.category,
            value: Number(c.revenue),
            rightLabel: `${formatCurrency(c.revenue)} (${c.ticketsSold} tix)`,
            accent: 'lavender',
          }))}
        />
      </div>

      {/* Revenue by Event Table */}
      <div className="rounded-2xl bg-[#181A20] vybe-border overflow-hidden">
        <div className="border-b border-white/[0.08] px-5 py-4">
          <h3 className="font-display text-sm font-bold text-[#F5F5F2]">Revenue by Event</h3>
        </div>
        {charts.revenueByEvent.length === 0 ? (
          <p className="p-6 text-center text-xs text-[#A4A6AE]">
            No confirmed event revenue in this date window.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#20232B] text-xs uppercase tracking-wider text-[#A4A6AE]">
                <tr>
                  <th className="px-5 py-3">Event</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Confirmed Orders</th>
                  <th className="px-4 py-3">Tickets Sold</th>
                  <th className="px-5 py-3 text-right">Confirmed Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {charts.revenueByEvent.map((ev) => (
                  <tr key={ev.eventId}>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-[#F5F5F2]">{ev.name}</div>
                      <div className="font-mono text-xs text-[#B9A5FF]">{ev.eventCode}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone="default">{ev.category}</Badge>
                    </td>
                    <td className="px-4 py-3.5 font-mono tabular-nums">{ev.bookingsCount}</td>
                    <td className="px-4 py-3.5 font-mono tabular-nums">{ev.ticketsSold}</td>
                    <td className="px-5 py-3.5 text-right font-mono font-semibold text-[#D6FF62] tabular-nums">
                      {formatCurrency(ev.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
