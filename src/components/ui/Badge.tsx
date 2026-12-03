import type { ReactNode } from 'react';

export type BadgeVariant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  neutral:
    'bg-slate-100 text-slate-700 border-slate-200/80 dark:bg-obs-elevated dark:text-obs-text-secondary dark:border-obs-border',
  primary:
    'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-[#3B82F6]/12 dark:text-[#60A5FA] dark:border-[#3B82F6]/30',
  success:
    'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-[#10B981]/12 dark:text-obs-accent-tint dark:border-[#10B981]/30',
  warning:
    'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-[#F59E0B]/12 dark:text-[#F59E0B] dark:border-[#F59E0B]/30',
  danger:
    'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-[#EF4444]/12 dark:text-[#FCA5A5] dark:border-[#EF4444]/30',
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
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${VARIANT_STYLES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
