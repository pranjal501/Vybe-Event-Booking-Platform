import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  tone?: 'default' | 'lime' | 'lavender' | 'danger' | 'neutral';
  className?: string;
}

export function Badge({ children, tone = 'default', className = '' }: BadgeProps) {
  const tones = {
    default: 'bg-[#181A20] text-[#F5F5F2] border-white/10',
    lime: 'bg-[#D6FF62]/15 text-[#D6FF62] border-[#D6FF62]/30',
    lavender: 'bg-[#B9A5FF]/15 text-[#B9A5FF] border-[#B9A5FF]/30',
    danger: 'bg-red-500/15 text-red-300 border-red-500/30',
    neutral: 'bg-white/5 text-[#A4A6AE] border-white/10',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
