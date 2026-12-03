import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';

type BannerVariant = 'info' | 'success' | 'warning' | 'danger';

const BANNER_STYLES: Record<BannerVariant, string> = {
  info: 'border-blue-200 bg-blue-50/80 text-blue-950 dark:border-[#3B82F6]/30 dark:bg-[#3B82F6]/10 dark:text-obs-text',
  success:
    'border-emerald-200 bg-emerald-50/80 text-emerald-950 dark:border-[#10B981]/30 dark:bg-[#10B981]/10 dark:text-obs-text',
  warning:
    'border-amber-200 bg-amber-50/80 text-amber-950 dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/10 dark:text-obs-text',
  danger: 'border-rose-200 bg-rose-50/80 text-rose-950 dark:border-[#EF4444]/30 dark:bg-[#EF4444]/10 dark:text-obs-text',
};

const ICON_MAP: Record<BannerVariant, ReactNode> = {
  info: <Info className="h-5 w-5 text-blue-600 dark:text-[#60A5FA] shrink-0" />,
  success: <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-obs-accent-tint shrink-0" />,
  warning: <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-obs-amber shrink-0" />,
  danger: <XCircle className="h-5 w-5 text-rose-600 dark:text-obs-danger shrink-0" />,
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
      className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${BANNER_STYLES[variant]} ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5">{ICON_MAP[variant]}</div>
        <div className="min-w-0">
          <div className="text-sm font-semibold">{title}</div>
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
