import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToastStore, type ToastItem, type ToastVariant } from '../../stores/useToastStore';

const VARIANT_META: Record<
  ToastVariant,
  { icon: typeof CheckCircle2; iconClass: string; barClass: string; borderClass: string }
> = {
  success: {
    icon: CheckCircle2,
    iconClass: 'text-emerald-600 dark:text-obs-accent-tint',
    barClass: 'bg-emerald-500 dark:bg-obs-accent',
    borderClass: 'border-emerald-200/80 dark:border-[#10B981]/35',
  },
  error: {
    icon: XCircle,
    iconClass: 'text-rose-600 dark:text-obs-danger',
    barClass: 'bg-rose-500 dark:bg-obs-danger',
    borderClass: 'border-rose-200/80 dark:border-[#EF4444]/35',
  },
  warning: {
    icon: AlertTriangle,
    iconClass: 'text-amber-600 dark:text-obs-amber',
    barClass: 'bg-amber-500 dark:bg-obs-amber',
    borderClass: 'border-amber-200/80 dark:border-[#F59E0B]/35',
  },
  info: {
    icon: Info,
    iconClass: 'text-blue-600 dark:text-[#60A5FA]',
    barClass: 'bg-blue-500 dark:bg-obs-blue',
    borderClass: 'border-blue-200/80 dark:border-obs-border',
  },
};

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: (id: string) => void }) {
  const [paused, setPaused] = useState(false);
  const [remainingMs, setRemainingMs] = useState(item.durationMs);
  const lastRef = useRef<number>(Date.now());

  useEffect(() => {
    if (paused) return;
    lastRef.current = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      const delta = now - lastRef.current;
      lastRef.current = now;
      setRemainingMs((prev) => {
        const next = Math.max(0, prev - delta);
        if (next === 0) {
          window.clearInterval(timer);
          onDismiss(item.id);
        }
        return next;
      });
    }, 50);

    return () => window.clearInterval(timer);
  }, [paused, item.id, onDismiss]);

  const meta = VARIANT_META[item.variant];
  const Icon = meta.icon;
  const pct = Math.max(0, Math.min(100, (remainingMs / Math.max(1, item.durationMs)) * 100));

  return (
    <div
      role="status"
      aria-live={item.variant === 'error' ? 'assertive' : 'polite'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`pointer-events-auto animate-toast-enter obs-overlay-shadow relative overflow-hidden rounded-xl border bg-white shadow-lg ring-1 ring-slate-900/5 dark:bg-obs-card dark:ring-0 ${meta.borderClass}`}
    >
      <div className="flex items-start gap-3 p-3.5 pr-9">
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${meta.iconClass}`} />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-slate-900 dark:text-obs-text">{item.title}</div>
          {item.description && (
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary">
              {item.description}
            </p>
          )}
          {item.action && (
            <button
              type="button"
              onClick={() => {
                item.action?.onClick();
                onDismiss(item.id);
              }}
              className="mt-2 inline-flex items-center text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-obs-accent-tint dark:hover:text-emerald-300"
            >
              {item.action.label}
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        aria-label="Tutup notifikasi"
        onClick={() => onDismiss(item.id)}
        className="absolute right-2.5 top-2.5 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-obs-text-muted dark:hover:bg-obs-elevated dark:hover:text-obs-text"
      >
        <X className="h-4 w-4" />
      </button>

      <div className="h-0.5 w-full bg-slate-100 dark:bg-obs-active">
        <div
          className={`h-full transition-[width] duration-75 ease-linear ${meta.barClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-label="Notifikasi"
      className="pointer-events-none fixed inset-x-4 top-4 z-50 flex flex-col gap-2.5 md:inset-x-auto md:top-auto md:bottom-5 md:right-5 md:w-[380px]"
    >
      {toasts.map((item) => (
        <ToastCard key={item.id} item={item} onDismiss={dismiss} />
      ))}
    </div>
  );
}
