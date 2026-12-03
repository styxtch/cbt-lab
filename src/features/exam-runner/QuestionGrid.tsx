import { useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { ActiveRunnerQuestion } from '../../db/types';
import { Button } from '../../components/ui/Button';

type StatusFilter = 'ALL' | 'UNANSWERED' | 'FLAGGED';

interface QuestionGridProps {
  questions: ActiveRunnerQuestion[];
  currentIndex: number;
  onSelectIndex: (index: number) => void;
  onFinish: () => void;
  submitting: boolean;
}

export function QuestionGrid({
  questions,
  currentIndex,
  onSelectIndex,
  onFinish,
  submitting,
}: QuestionGridProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const categories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const q of questions) {
      if (!seen.has(q.categoryCode)) {
        seen.set(q.categoryCode, q.categoryName);
      }
    }
    return Array.from(seen.entries());
  }, [questions]);

  const stats = useMemo(() => {
    let answered = 0;
    let flagged = 0;
    for (const q of questions) {
      if (q.selectedOptionLabel) answered += 1;
      if (q.isFlagged) flagged += 1;
    }
    return {
      answered,
      flagged,
      unanswered: questions.length - answered,
    };
  }, [questions]);

  const filteredItems = useMemo(() => {
    return questions
      .map((q, index) => ({ q, index }))
      .filter(({ q }) => {
        if (categoryFilter !== 'ALL' && q.categoryCode !== categoryFilter) return false;
        if (statusFilter === 'UNANSWERED' && q.selectedOptionLabel !== null) return false;
        if (statusFilter === 'FLAGGED' && !q.isFlagged) return false;
        return true;
      });
  }, [questions, statusFilter, categoryFilter]);

  return (
    <div className="flex flex-col gap-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-obs-text-muted">
            Navigasi Soal
          </h2>
          <span className="tabular-nums-mono text-xs font-semibold text-slate-600 dark:text-obs-text-secondary">
            {stats.answered}/{questions.length} terjawab
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: 'ALL' as const, label: `Semua (${questions.length})` },
            { id: 'UNANSWERED' as const, label: `Kosong (${stats.unanswered})` },
            { id: 'FLAGGED' as const, label: `Ragu (${stats.flagged})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`rounded-lg border border-transparent px-2 py-1.5 text-[11px] font-medium transition-colors ${
                statusFilter === f.id
                  ? 'bg-slate-900 text-white dark:border-obs-border dark:bg-obs-active dark:text-obs-text dark:font-semibold'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover dark:hover:text-obs-text'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {categories.length > 1 && (
          <div className="flex flex-wrap gap-1 pt-1">
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                categoryFilter === 'ALL'
                  ? 'bg-blue-600 text-white dark:bg-obs-accent dark:text-obs-canvas dark:font-semibold'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover'
              }`}
            >
              Semua Kategori
            </button>
            {categories.map(([code]) => (
              <button
                key={code}
                type="button"
                onClick={() => setCategoryFilter(code)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                  categoryFilter === code
                    ? 'bg-blue-600 text-white dark:bg-obs-accent dark:text-obs-canvas dark:font-semibold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Number Grid */}
      <div className="-mx-1.5 max-h-72 overflow-y-auto p-1.5 lg:max-h-[340px]">
        {filteredItems.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500 dark:text-obs-text-muted">
            Tidak ada soal pada filter ini.
          </p>
        ) : (
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-5">
            {filteredItems.map(({ q, index }) => {
              const isCurrent = index === currentIndex;
              const answered = q.selectedOptionLabel !== null;
              const flagged = q.isFlagged;

              let colorClass =
                'border-slate-200 bg-white text-slate-700 hover:border-blue-300 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover dark:hover:text-obs-text';
              if (flagged) {
                colorClass =
                  'border-amber-500 bg-amber-400 text-slate-950 font-semibold hover:bg-amber-300 dark:border-obs-amber dark:bg-obs-amber dark:text-obs-canvas';
              } else if (answered) {
                colorClass =
                  'border-emerald-500 bg-emerald-500 text-white font-semibold hover:bg-emerald-600 dark:border-obs-accent dark:bg-obs-accent dark:text-obs-canvas dark:hover:bg-obs-accent-hover';
              }

              return (
                <button
                  key={q.answerId}
                  type="button"
                  onClick={() => onSelectIndex(index)}
                  aria-label={`Soal nomor ${q.displayOrder}`}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`tabular-nums-mono relative flex h-10 items-center justify-center rounded-lg border text-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-obs-accent ${colorClass} ${
                    isCurrent
                      ? 'ring-2 ring-blue-600 ring-offset-2 font-bold dark:ring-obs-text dark:ring-offset-obs-card'
                      : ''
                  }`}
                >
                  {q.displayOrder}
                  {flagged && answered && (
                    <span
                      title="Ditandai ragu dan sudah dijawab"
                      className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-emerald-700 dark:bg-obs-canvas"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500 dark:border-obs-border-subtle dark:text-obs-text-secondary">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-emerald-500 dark:bg-obs-accent" /> Terjawab
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-amber-400 dark:bg-obs-amber" /> Ragu-ragu
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-slate-300 bg-white dark:border-obs-border dark:bg-obs-elevated" />{' '}
          Kosong
        </span>
      </div>

      <Button
        size="lg"
        className="w-full"
        loading={submitting}
        icon={<CheckCircle2 className="h-4 w-4" />}
        onClick={onFinish}
      >
        Selesai & Kumpulkan
      </Button>
    </div>
  );
}
