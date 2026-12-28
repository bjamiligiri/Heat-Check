import type { StorageCheckState } from '../lib/decisionSupport';

interface ThermalStatusIconProps {
  state: StorageCheckState;
  className?: string;
}

/**
 * Compact Swiss-precision thermal illustration for the consumer result card.
 * Pure decorative indicator — paired with explicit text labels for accessibility.
 */
export function ThermalStatusIcon({ state, className = '' }: ThermalStatusIconProps) {
  if (state === 'possible_exposure') {
    return (
      <svg
        width="52"
        height="52"
        viewBox="0 0 52 52"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <rect x="1" y="1" width="50" height="50" rx="14" fill="#FCE7C2" stroke="#E5B66E" strokeWidth="1.2" />
        {/* Dashed threshold */}
        <line x1="11" y1="27" x2="41" y2="27" stroke="#B45309" strokeWidth="1.5" strokeDasharray="3 3" />
        {/* Curve rising past limit */}
        <path
          d="M11 33 C17 33, 19 20, 27 18 C33 16.5, 36 23, 41 21"
          stroke="#9A3412"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Peak marker */}
        <circle cx="27" cy="18" r="3.5" fill="#B45309" stroke="#FFF8EC" strokeWidth="1.5" />
      </svg>
    );
  }

  if (state === 'no_excursion') {
    return (
      <svg
        width="52"
        height="52"
        viewBox="0 0 52 52"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <rect x="1" y="1" width="50" height="50" rx="14" fill="#EEF2F9" stroke="#CBD5E1" strokeWidth="1.2" />
        {/* Dashed threshold above steady band */}
        <line x1="11" y1="19" x2="41" y2="19" stroke="#475569" strokeWidth="1.5" strokeDasharray="3 3" />
        {/* Calm steady thermal curve */}
        <path
          d="M11 31 C18 30, 22 25, 28 26 C34 27, 37 29, 41 28"
          stroke="#1D4ED8"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="28" cy="26" r="3" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="1.5" />
      </svg>
    );
  }

  return (
    <svg
      width="52"
      height="52"
      viewBox="0 0 52 52"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect x="1" y="1" width="50" height="50" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
      {/* Broken neutral thermometer outline */}
      <path
        d="M23 15a3 3 0 0 1 6 0v14.1a6.5 6.5 0 1 1-6 0V15Z"
        stroke="#64748B"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line x1="16" y1="22" x2="36" y2="22" stroke="#94A3B8" strokeWidth="1.4" strokeDasharray="2.5 2.5" />
      <circle cx="26" cy="34.5" r="2.5" fill="#94A3B8" />
    </svg>
  );
}
