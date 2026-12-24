import type { ReactNode } from 'react';

export type BadgeVariant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  neutral:
    'bg-light-elevated text-slate-600 border-slate-900/8 dark:bg-obs-elevated dark:text-obs-text-secondary dark:border-white/8',
  primary:
    'bg-[#3B5BDB]/10 text-brand border-[#3B5BDB]/25 dark:bg-[#3B5BDB]/16 dark:text-brand-tint dark:border-[#849DFF]/30',
  success:
    'bg-emerald-500/11 text-emerald-700 border-emerald-500/28 dark:bg-[#10B981]/14 dark:text-obs-accent-tint dark:border-[#10B981]/32',
  warning:
    'bg-amber-500/12 text-amber-800 border-amber-500/30 dark:bg-[#F59E0B]/14 dark:text-[#FBBF24] dark:border-[#F59E0B]/32',
  danger:
    'bg-rose-500/11 text-rose-700 border-rose-500/28 dark:bg-[#EF4444]/14 dark:text-[#FCA5A5] dark:border-[#EF4444]/32',
};

export function Badge({
  variant = 'neutral',
  children,
  className = '',
}: {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold ${VARIANT_STYLES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
