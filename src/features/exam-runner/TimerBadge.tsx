import { Clock } from 'lucide-react';
import { formatCountdown } from '../../utils/formatTime';

interface TimerBadgeProps {
  remainingSeconds: number;
}

export function TimerBadge({ remainingSeconds }: TimerBadgeProps) {
  const isCritical = remainingSeconds <= 60;
  const isWarning = remainingSeconds > 60 && remainingSeconds <= 300;

  const styleClass = isCritical
    ? 'border-rose-300 bg-rose-50 text-rose-700 animate-pulse dark:border-[#EF4444]/40 dark:bg-[#EF4444]/12 dark:text-[#FCA5A5]'
    : isWarning
    ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-[#F59E0B]/40 dark:bg-[#F59E0B]/12 dark:text-obs-amber'
    : 'border-slate-200 bg-slate-100 text-slate-900 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text';

  return (
    <div
      aria-label={`Sisa waktu ${formatCountdown(remainingSeconds)}`}
      className={`tabular-nums-mono inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-sm font-semibold ${styleClass}`}
    >
      <Clock className="h-4 w-4 shrink-0" />
      <span>{formatCountdown(remainingSeconds)}</span>
    </div>
  );
}
