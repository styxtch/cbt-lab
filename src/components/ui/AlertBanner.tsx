import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';

type BannerVariant = 'info' | 'success' | 'warning' | 'danger';

const BANNER_STYLES: Record<BannerVariant, string> = {
  info: 'border-[#3B5BDB]/25 bg-[#3B5BDB]/8 text-slate-900 dark:border-[#849DFF]/28 dark:bg-[#3B5BDB]/12 dark:text-obs-text',
  success:
    'border-emerald-500/28 bg-emerald-500/8 text-emerald-950 dark:border-[#10B981]/30 dark:bg-[#10B981]/10 dark:text-obs-text',
  warning:
    'border-amber-500/30 bg-amber-500/10 text-amber-950 dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/10 dark:text-obs-text',
  danger:
    'border-rose-500/28 bg-rose-500/8 text-rose-950 dark:border-[#EF4444]/30 dark:bg-[#EF4444]/10 dark:text-obs-text',
};

const ICON_MAP: Record<BannerVariant, ReactNode> = {
  info: <Info className="h-5 w-5 shrink-0 text-brand dark:text-brand-tint" />,
  success: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-obs-accent-tint" />,
  warning: <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-obs-amber" />,
  danger: <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-obs-danger" />,
};

interface AlertBannerProps {
  variant?: BannerVariant;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function AlertBanner({
  variant = 'info',
  title,
  description,
  action,
  className = '',
}: AlertBannerProps) {
  return (
    <div
      className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${BANNER_STYLES[variant]} ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5">{ICON_MAP[variant]}</div>
        <div className="min-w-0">
          <div className="text-sm font-bold">{title}</div>
          {description && (
            <div className="mt-0.5 text-xs opacity-85 dark:text-obs-text-secondary dark:opacity-100">
              {description}
            </div>
          )}
        </div>
      </div>
      {action && <div className="shrink-0 sm:ml-4">{action}</div>}
    </div>
  );
}
