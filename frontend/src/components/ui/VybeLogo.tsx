export function VybeLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="26"
          height="26"
          rx="7"
          fill="#181A20"
          stroke="rgba(255,255,255,0.14)"
        />
        <path
          d="M7.5 9.5L13.2 19.5L14.8 19.5L20.5 9.5"
          stroke="#D6FF62"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="14" cy="8.2" r="1.4" fill="#B9A5FF" />
      </svg>
      <span className="font-display text-lg font-extrabold tracking-[-0.04em] text-[#F5F5F2]">
        VYBE
      </span>
      {!compact && (
        <span className="hidden sm:inline-block h-3.5 w-px bg-white/15" aria-hidden="true" />
      )}
    </span>
  );
}
