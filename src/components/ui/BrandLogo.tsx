import { useId } from 'react';

interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = 'h-9 w-9' }: BrandLogoProps) {
  const uid = useId().replace(/:/g, '');
  const bgLightId = `cbt-logo-bg-light-${uid}`;
  const bgDarkId = `cbt-logo-bg-dark-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={bgLightId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4C6EF5" />
          <stop offset="100%" stopColor="#3B5BDB" />
        </linearGradient>
        <linearGradient id={bgDarkId} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D222D" />
          <stop offset="100%" stopColor="#11151D" />
        </linearGradient>
      </defs>

      {/* Outer Container (Light / Dark Obsidian Mono) */}
      <rect width="64" height="64" rx="16" fill={`url(#${bgLightId})`} className="dark:hidden" />
      <rect width="64" height="64" rx="16" fill={`url(#${bgDarkId})`} className="hidden dark:block" />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="15"
        strokeWidth="1.5"
        className="stroke-white/18 dark:stroke-white/14"
      />

      {/* Exam Sheet Card */}
      <rect
        x="14"
        y="12"
        width="32"
        height="40"
        rx="6"
        className="fill-white/96 dark:fill-[#0B0E14] dark:stroke-white/12"
        strokeWidth="1.2"
      />

      {/* Question Header Bar */}
      <rect
        x="20"
        y="19"
        width="18"
        height="3.6"
        rx="1.8"
        className="fill-[#3B5BDB] dark:fill-[#E2E8F0]"
      />

      {/* Option Rows */}
      <circle cx="22" cy="29" r="2.2" className="fill-[#94A3B8] dark:fill-[#64748B]" />
      <rect
        x="27"
        y="27.4"
        width="13"
        height="3.2"
        rx="1.6"
        className="fill-[#CBD5E1] dark:fill-[#475569]"
      />

      <circle cx="22" cy="36.5" r="2.2" className="fill-[#3B5BDB] dark:fill-[#CBD5E1]" />
      <rect
        x="27"
        y="34.9"
        width="11"
        height="3.2"
        rx="1.6"
        className="fill-[#3B5BDB]/45 dark:fill-[#94A3B8]/60"
      />

      <circle cx="22" cy="44" r="2.2" className="fill-[#94A3B8] dark:fill-[#64748B]" />
      <rect
        x="27"
        y="42.4"
        width="9"
        height="3.2"
        rx="1.6"
        className="fill-[#CBD5E1] dark:fill-[#475569]"
      />

      {/* Floating Verified Badge (Emerald in Light, Dark Obsidian in Dark) */}
      <circle
        cx="45"
        cy="44"
        r="11"
        strokeWidth="2.5"
        className="fill-[#10B981] stroke-[#3B5BDB] dark:fill-[#252D3D] dark:stroke-[#11151D]"
      />
      <circle
        cx="45"
        cy="44"
        r="9.4"
        strokeWidth="1"
        className="hidden stroke-white/18 dark:block"
      />
      <path
        d="M40.5 44.2L43.5 47.2L49.8 40.8"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-white dark:stroke-[#E2E8F0]"
      />
    </svg>
  );
}
