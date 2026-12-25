import { Clock } from 'lucide-react';
import { formatCountdown } from '../../utils/formatTime';

interface TimerBadgeProps {
  remainingSeconds: number;
}

export function TimerBadge({ remainingSeconds }: TimerBadgeProps) {
  const isCritical = remainingSeconds <= 60;
  const isWarning = remainingSeconds > 60 && remainingSeconds <= 300;

  const styleClass = isCritical
    ? 'border-rose-500/40 bg-rose-500/12 text-rose-700 animate-pulse dark:border-[#EF4444]/40 dark:bg-[#EF4444]/14 dark:text-[#FCA5A5]'
    : isWarning
    ? 'border-amber-500/40 bg-amber-500/12 text-amber-800 dark:border-[#F59E0B]/40 dark:bg-[#F59E0B]/14 dark:text-[#FBBF24]'
    : 'border-slate-900/10 bg-white text-slate-900 shadow-xs dark:border-white/10 dark:bg-obs-card dark:text-obs-text dark:shadow-none';

  return (
    <div
      aria-label={`Sisa waktu ${formatCountdown(remainingSeconds)}`}
      className={`tabular-nums-mono inline-flex h-[38px] items-center gap-2 rounded-[11px] border px-3.5 text-sm font-bold ${styleClass}`}
    >
      <Clock className="h-3.5 w-3.5 shrink-0 opacity-75" />
      <span>{formatCountdown(remainingSeconds)}</span>
    </div>
  );
}
