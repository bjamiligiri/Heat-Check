export function HeatCheckMark({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect x="1.5" y="1.5" width="25" height="25" rx="6" fill="#0F1E36" />
      <rect x="12.2" y="5.7" width="3.6" height="12.2" rx="1.8" stroke="#FAF9F6" strokeWidth="1.4" />
      <circle cx="14" cy="19.3" r="3.1" fill="#3B82F6" />
      <line x1="12.2" y1="10.8" x2="15.8" y2="10.8" stroke="#F59E0B" strokeWidth="1.7" />
      <line x1="18.2" y1="10.8" x2="21.5" y2="10.8" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="6.5" y1="10.8" x2="9.8" y2="10.8" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
