import { useEffect, useRef } from 'react';
import { AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import { useConfirmStore, type ConfirmSummaryItem, type ConfirmVariant } from '../../stores/useConfirmStore';
import { Button } from '../ui/Button';

const VARIANT_CONFIG: Record<
  ConfirmVariant,
  { icon: typeof Info; iconBg: string; iconColor: string; buttonVariant: 'primary' | 'warning' | 'danger' }
> = {
  info: {
    icon: Info,
    iconBg: 'bg-[#3B5BDB]/10 dark:bg-[#3B5BDB]/16 dark:border dark:border-[#849DFF]/30',
    iconColor: 'text-brand dark:text-brand-tint',
    buttonVariant: 'primary',
  },
  warning: {
    icon: AlertTriangle,
    iconBg: 'bg-amber-50 dark:bg-[#F59E0B]/12 dark:border dark:border-[#F59E0B]/30',
    iconColor: 'text-amber-600 dark:text-obs-amber',
    buttonVariant: 'primary',
  },
  danger: {
    icon: ShieldAlert,
    iconBg: 'bg-rose-50 dark:bg-[#EF4444]/12 dark:border dark:border-[#EF4444]/30',
    iconColor: 'text-rose-600 dark:text-obs-danger',
    buttonVariant: 'danger',
  },
};

const SUMMARY_TONE: Record<NonNullable<ConfirmSummaryItem['tone']>, string> = {
  neutral:
    'border-slate-200 bg-slate-50 text-slate-900 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text',
  success:
    'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-[#10B981]/30 dark:bg-[#10B981]/12 dark:text-obs-accent-tint',
  warning:
    'border-amber-200 bg-amber-50/70 text-amber-800 dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/12 dark:text-obs-amber',
  danger:
    'border-rose-200 bg-rose-50/70 text-rose-800 dark:border-[#EF4444]/30 dark:bg-[#EF4444]/12 dark:text-[#FCA5A5]',
};

export function ConfirmDialogHost() {
  const active = useConfirmStore((s) => s.active);
  const respond = useConfirmStore((s) => s.respond);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const confirmBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!active) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Pada modal danger, arahkan fokus awal ke tombol aman (Batal / Tetap) agar tidak sengaja tertekan Enter
    if (active.variant === 'danger') {
      cancelBtnRef.current?.focus();
    } else {
      confirmBtnRef.current?.focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !active.preventBackdropClose) {
        e.preventDefault();
        respond(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [active, respond]);

  if (!active) return null;

  const cfg = VARIANT_CONFIG[active.variant ?? 'info'];
  const Icon = cfg.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
    >
      <div
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-xs transition-opacity dark:bg-black/65"
        onClick={() => {
          if (!active.preventBackdropClose) {
            respond(false);
          }
        }}
      />

      <div className="animate-modal-enter obs-overlay-shadow relative z-10 w-full max-w-md rounded-2xl border border-slate-900/10 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-obs-card">
        <div className="flex items-start gap-3.5">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${cfg.iconBg}`}>
            <Icon className={`h-5 w-5 ${cfg.iconColor}`} />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id="confirm-dialog-title"
              className="text-base font-semibold text-slate-900 dark:text-obs-text"
            >
              {active.title}
            </h2>
            <p
              id="confirm-dialog-desc"
              className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-obs-text-secondary"
            >
              {active.description}
            </p>
          </div>
        </div>

        {active.summaryItems && active.summaryItems.length > 0 && (
          <div className="mt-5 grid grid-cols-3 gap-2.5">
            {active.summaryItems.map((item) => (
              <div
                key={item.label}
                className={`rounded-xl border px-3 py-2.5 text-center ${
                  SUMMARY_TONE[item.tone ?? 'neutral']
                }`}
              >
                <div className="text-[11px] font-medium opacity-85">{item.label}</div>
                <div className="tabular-nums-mono mt-0.5 text-base font-bold sm:text-lg">{item.value}</div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button ref={cancelBtnRef} variant="secondary" onClick={() => respond(false)}>
            {active.cancelText ?? 'Batal'}
          </Button>
          <Button
            ref={confirmBtnRef}
            variant={cfg.buttonVariant}
            onClick={() => respond(true)}
          >
            {active.confirmText ?? 'Konfirmasi'}
          </Button>
        </div>
      </div>
    </div>
  );
}
