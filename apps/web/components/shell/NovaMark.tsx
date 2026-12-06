import { useId } from "react";

/** The NovaStar mark: a four-point star over a ring, lit in aurora. */
export function NovaMark({ size = 22, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden>
      <defs>
        <linearGradient id={`nm-${id}`} x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#d9fff1" />
          <stop offset="0.45" stopColor="#3ee6b0" />
          <stop offset="1" stopColor="#22c7d8" />
        </linearGradient>
        <radialGradient id={`ng-${id}`} cx="16" cy="16" r="16" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3ee6b0" stopOpacity="0.35" />
          <stop offset="1" stopColor="#3ee6b0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="16" cy="16" r="16" fill={`url(#ng-${id})`} />
      <circle cx="16" cy="16" r="10.5" stroke={`url(#nm-${id})`} strokeOpacity="0.55" strokeWidth="1.2" />
      <path d="M16 3.5 C16.9 11 21 15.1 28.5 16 C21 16.9 16.9 21 16 28.5 C15.1 21 11 16.9 3.5 16 C11 15.1 15.1 11 16 3.5 Z" fill={`url(#nm-${id})`} />
      <circle cx="16" cy="16" r="1.8" fill="#06100c" />
    </svg>
  );
}
