import { formatCurrency } from '../../utils/format';

export function TimeSeriesBarChart({
  title,
  subtitle,
  items,
  emptyLabel = 'No activity in selected range',
}: {
  title: string;
  subtitle: string;
  items: Array<{ label: string; value: number; secondary?: number; formattedValue?: string }>;
  emptyLabel?: string;
}) {
  const maxVal = Math.max(1, ...items.map((i) => i.value + (i.secondary ?? 0)));

  return (
    <div className="rounded-2xl bg-[#181A20] vybe-border p-5 flex flex-col justify-between">
      <div>
        <h3 className="font-display text-sm font-bold text-[#F5F5F2]">{title}</h3>
        <p className="mt-0.5 text-xs text-[#A4A6AE]">{subtitle}</p>
      </div>

      {items.length === 0 ? (
        <div className="my-10 text-center text-xs text-[#A4A6AE]">{emptyLabel}</div>
      ) : (
        <div className="mt-5 flex items-end gap-2 h-40 overflow-x-auto pb-1">
          {items.map((item) => {
            const total = item.value + (item.secondary ?? 0);
            const pct = Math.max(6, Math.round((total / maxVal) * 100));
            const secPct =
              item.secondary && total > 0 ? Math.round((item.secondary / total) * 100) : 0;

            return (
              <div
                key={item.label}
                className="group flex-1 min-w-[26px] flex flex-col items-center gap-1.5 h-full justify-end"
                title={`${item.label}: ${item.formattedValue ?? total}`}
              >
                <span className="font-mono text-[10px] text-[#A4A6AE] opacity-0 group-hover:opacity-100 transition-opacity tabular-nums">
                  {item.formattedValue ?? total}
                </span>
                <div
                  className="w-full max-w-[34px] rounded-t-lg overflow-hidden bg-[#20232B] flex flex-col justify-end transition-all"
                  style={{ height: `${pct}%` }}
                >
                  {secPct > 0 && (
                    <div
                      className="w-full bg-red-400/70"
                      style={{ height: `${secPct}%` }}
                    />
                  )}
                  <div className="w-full flex-1 bg-[#D6FF62] group-hover:bg-[#e1ff8d] transition-colors" />
                </div>
                <span className="font-mono text-[10px] text-[#A4A6AE] truncate max-w-full">
                  {item.label.slice(5)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function DonutStatusChart({
  confirmed,
  cancelled,
}: {
  confirmed: number;
  cancelled: number;
}) {
  const total = confirmed + cancelled;
  const confirmedPct = total > 0 ? Math.round((confirmed / total) * 100) : 0;
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashConfirmed = total > 0 ? (confirmed / total) * circumference : 0;

  return (
    <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
      <h3 className="font-display text-sm font-bold text-[#F5F5F2]">Booking Status Split</h3>
      <p className="mt-0.5 text-xs text-[#A4A6AE]">Confirmed vs cancelled reservations</p>

      <div className="mt-5 flex items-center justify-between gap-4">
        <div className="relative h-28 w-28 shrink-0">
          <svg viewBox="0 0 110 110" className="h-full w-full -rotate-90">
            <circle
              cx="55"
              cy="55"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="12"
            />
            {total > 0 && (
              <>
                <circle
                  cx="55"
                  cy="55"
                  r={radius}
                  fill="none"
                  stroke="#F87171"
                  strokeWidth="12"
                  strokeDasharray={`${circumference} ${circumference}`}
                />
                <circle
                  cx="55"
                  cy="55"
                  r={radius}
                  fill="none"
                  stroke="#D6FF62"
                  strokeWidth="12"
                  strokeDasharray={`${dashConfirmed} ${circumference}`}
                />
              </>
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-lg font-bold text-[#F5F5F2] tabular-nums">
              {confirmedPct}%
            </span>
            <span className="text-[10px] text-[#A4A6AE]">Confirmed</span>
          </div>
        </div>

        <div className="flex-1 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-[#F5F5F2]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D6FF62]" />
              Confirmed
            </span>
            <span className="font-mono font-semibold text-[#F5F5F2] tabular-nums">
              {confirmed}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-[#F5F5F2]">
              <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
              Cancelled
            </span>
            <span className="font-mono font-semibold text-red-300 tabular-nums">{cancelled}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HorizontalDistributionChart({
  title,
  subtitle,
  rows,
}: {
  title: string;
  subtitle: string;
  rows: Array<{ label: string; value: number; rightLabel: string; accent?: 'lime' | 'lavender' }>;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));

  return (
    <div className="rounded-2xl bg-[#181A20] vybe-border p-5">
      <h3 className="font-display text-sm font-bold text-[#F5F5F2]">{title}</h3>
      <p className="mt-0.5 text-xs text-[#A4A6AE]">{subtitle}</p>

      {rows.length === 0 ? (
        <p className="my-8 text-center text-xs text-[#A4A6AE]">No records available</p>
      ) : (
        <div className="mt-4 space-y-3.5">
          {rows.map((row) => {
            const pct = Math.max(4, Math.round((row.value / max) * 100));
            return (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-[#F5F5F2] font-medium">{row.label}</span>
                  <span className="font-mono text-[#A4A6AE] shrink-0 tabular-nums">
                    {row.rightLabel}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#20232B] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      row.accent === 'lavender' ? 'bg-[#B9A5FF]' : 'bg-[#D6FF62]'
                    }`}
                    style={{ width: `${row.value === 0 ? 0 : pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function RevenueLineSummary({
  items,
}: {
  items: Array<{ date: string; revenue: string }>;
}) {
  return (
    <TimeSeriesBarChart
      title="Revenue Over Time"
      subtitle="Confirmed booking revenue by day"
      items={items.map((i) => ({
        label: i.date,
        value: Number(i.revenue),
        formattedValue: formatCurrency(i.revenue),
      }))}
      emptyLabel="No confirmed revenue in selected period"
    />
  );
}
