import { Clock, PlayCircle } from 'lucide-react';
import { formatCountdown } from '../../utils/formatTime';

interface ExamCountdownModalProps {
  seconds: number;
  mode: 'START' | 'RESUME';
  sessionTitle: string;
  totalQuestions: number;
  remainingSeconds: number;
  isBknLight?: boolean;
}

export function ExamCountdownModal({
  seconds,
  mode,
  sessionTitle,
  totalQuestions,
  remainingSeconds,
  isBknLight = false,
}: ExamCountdownModalProps) {
  const heading = mode === 'RESUME' ? 'Melanjutkan Ujian' : 'Bersiap Memulai Ujian';
  const ringProgress = Math.max(0, Math.min(1, seconds / 3));
  const circumference = 2 * Math.PI * 52;
  const dashOffset = circumference * (1 - ringProgress);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md ${
        isBknLight ? 'bg-slate-900/50' : 'bg-slate-950/60 dark:bg-black/75'
      }`}
      role="dialog"
      aria-modal="true"
      aria-live="assertive"
      aria-label={`${heading} dalam ${seconds} detik`}
    >
      <div
        className={`animate-modal-enter relative w-full max-w-sm overflow-hidden rounded-[24px] border p-7 text-center shadow-2xl ${
          isBknLight
            ? 'border-slate-200 bg-white text-slate-900'
            : 'obs-overlay-shadow border-slate-900/10 bg-white text-slate-900 dark:border-white/12 dark:bg-obs-card dark:text-obs-text'
        }`}
      >
        {/* Top Accent Strip */}
        <div
          className={`absolute inset-x-0 top-0 h-[4px] ${
            isBknLight
              ? 'bg-gradient-to-r from-[#4B75E6] via-[#5968E2] to-[#6B57D8]'
              : 'bg-brand'
          }`}
        />

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-bold ${
            isBknLight
              ? 'bg-[#EFF6FF] text-[#1570EF]'
              : 'bg-[#3B5BDB]/10 text-brand dark:bg-[#3B5BDB]/18 dark:text-brand-tint'
          }`}
        >
          <PlayCircle className="h-3.5 w-3.5" />
          {heading}
        </span>

        <h2
          className={`mt-3 line-clamp-2 text-[16px] font-extrabold leading-snug tracking-tight ${
            isBknLight ? 'text-slate-900' : 'text-slate-900 dark:text-obs-text'
          }`}
        >
          {sessionTitle}
        </h2>

        {/* Animated Circular 3-2-1 Countdown */}
        <div className="relative mx-auto my-6 flex h-32 w-32 items-center justify-center">
          <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              strokeWidth="7"
              className={
                isBknLight
                  ? 'stroke-slate-100'
                  : 'stroke-slate-100 dark:stroke-white/8'
              }
            />
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className={`transition-[stroke-dashoffset] duration-700 ease-out ${
                isBknLight ? 'stroke-[#1570EF]' : 'stroke-brand dark:stroke-brand-tint'
              }`}
            />
          </svg>
          <span
            key={seconds}
            className={`animate-countdown-pop tabular-nums-mono text-5xl font-extrabold tracking-tight ${
              isBknLight ? 'text-[#1570EF]' : 'text-brand dark:text-brand-tint'
            }`}
          >
            {seconds}
          </span>
        </div>

        {/* Session Info Pills */}
        <div
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold ${
            isBknLight
              ? 'bg-slate-100 text-slate-700'
              : 'bg-light-elevated text-slate-700 dark:bg-obs-elevated dark:text-obs-text-secondary'
          }`}
        >
          <Clock className="h-3.5 w-3.5 opacity-75" />
          <span className="tabular-nums-mono">{formatCountdown(remainingSeconds)}</span>
          <span className="opacity-45">·</span>
          <span className="tabular-nums-mono">{totalQuestions} soal</span>
        </div>

        <p
          className={`mt-3 text-xs leading-relaxed ${
            isBknLight ? 'text-slate-500' : 'text-slate-500 dark:text-obs-text-muted'
          }`}
        >
          Timer ujian baru berjalan setelah hitungan mundur selesai.
        </p>
      </div>
    </div>
  );
}
