import React from 'react';

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-white/[0.06] ${className}`} />;
}

export function EventCardSkeleton() {
  return (
    <div className="rounded-2xl bg-[#20232B] vybe-border overflow-hidden">
      <Skeleton className="h-56 w-full rounded-none" />
      <div className="p-5 space-y-3">
        <div className="flex justify-between">
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-5 w-16" />
        </div>
        <Skeleton className="h-6 w-4/5" />
        <Skeleton className="h-4 w-2/3" />
        <div className="pt-3 flex items-center justify-between border-t border-white/10">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-9 w-28" />
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-[#181A20] vybe-border p-10 text-center flex flex-col items-center justify-center">
      <div className="h-12 w-12 rounded-2xl bg-[#20232B] vybe-border flex items-center justify-center text-[#B9A5FF] mb-4">
        {icon}
      </div>
      <h3 className="font-display text-lg font-bold text-[#F5F5F2]">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-[#A4A6AE]">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
