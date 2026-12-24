interface ProgressBarProps {
  value: number;
  max: number;
  markerValue?: number | null;
  markerLabel?: string;
  tone?: 'primary' | 'success' | 'warning' | 'danger';
  className?: string;
}

const TONE_FILL = {
  primary: 'bg-brand',
  success: 'bg-emerald-500 dark:bg-obs-accent',
  warning: 'bg-amber-500 dark:bg-obs-amber',
  danger: 'bg-rose-500 dark:bg-obs-danger',
};

export function ProgressBar({
  value,
  max,
  markerValue,
  markerLabel,
  tone = 'primary',
  className = '',
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1;
  const pct = Math.max(0, Math.min(100, (Math.max(0, value) / safeMax) * 100));
  const markerPct =
    markerValue !== undefined && markerValue !== null
      ? Math.max(0, Math.min(100, (markerValue / safeMax) * 100))
      : null;

  return (
    <div
      className={`relative h-2.5 w-full rounded-full bg-light-elevated dark:bg-obs-elevated ${
        markerPct !== null ? 'overflow-visible' : 'overflow-hidden'
      } ${className}`}
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${TONE_FILL[tone]}`}
        style={{ width: `${pct}%` }}
      />
      {markerPct !== null && (
        <div
          title={markerLabel ?? `Passing Grade: ${markerValue}`}
          className="absolute -inset-y-1 w-[2.5px] rounded-full bg-slate-900 dark:bg-obs-text"
          style={{ left: `${markerPct}%` }}
        />
      )}
    </div>
  );
}
