import { useId } from 'react';

interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = 'h-9 w-9' }: BrandLogoProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `cbt-logo-bg-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4C6EF5" />
          <stop offset="100%" stopColor="#3B5BDB" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${bgId})`} />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="15"
        stroke="#FFFFFF"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />
      {/* Exam Sheet Card */}
      <rect x="14" y="12" width="32" height="40" rx="6" fill="#FFFFFF" fillOpacity="0.96" />
      {/* Question Header Bar */}
      <rect x="20" y="19" width="18" height="3.6" rx="1.8" fill="#3B5BDB" />
      {/* Option Rows */}
      <circle cx="22" cy="29" r="2.2" fill="#94A3B8" />
      <rect x="27" y="27.4" width="13" height="3.2" rx="1.6" fill="#CBD5E1" />
      <circle cx="22" cy="36.5" r="2.2" fill="#3B5BDB" />
      <rect x="27" y="34.9" width="11" height="3.2" rx="1.6" fill="#3B5BDB" fillOpacity="0.45" />
      <circle cx="22" cy="44" r="2.2" fill="#94A3B8" />
      <rect x="27" y="42.4" width="9" height="3.2" rx="1.6" fill="#CBD5E1" />
      {/* Floating Verified Emerald Badge */}
      <circle cx="45" cy="44" r="11" fill="#10B981" stroke="#3B5BDB" strokeWidth="2.5" />
      <path
        d="M40.5 44.2L43.5 47.2L49.8 40.8"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
