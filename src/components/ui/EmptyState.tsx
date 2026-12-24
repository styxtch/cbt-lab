import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[18px] border border-dashed border-slate-900/14 bg-white/80 px-6 py-12 text-center surface-card dark:border-white/12 dark:bg-obs-card/90">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-900/8 bg-light-elevated text-slate-500 dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text-secondary">
        {icon}
      </div>
      <h3 className="text-base font-bold text-slate-900 dark:text-obs-text">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-obs-text-secondary">{description}</p>
      {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">{action}</div>}
    </div>
  );
}
