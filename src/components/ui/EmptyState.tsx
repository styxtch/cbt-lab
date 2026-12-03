import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white/70 px-6 py-12 text-center dark:border-obs-border dark:bg-obs-card/80">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-transparent bg-slate-100 text-slate-500 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-obs-text">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-obs-text-secondary">{description}</p>
      {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">{action}</div>}
    </div>
  );
}
