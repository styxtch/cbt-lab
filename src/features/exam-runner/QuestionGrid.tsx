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
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-slate-400 dark:text-obs-text-muted">
            Navigasi Soal
          </h2>
          <span className="tabular-nums-mono text-xs font-bold text-slate-700 dark:text-obs-text">
            {stats.answered}/{questions.length} terjawab
          </span>
        </div>

        {/* Segmented Status Filter */}
        <div className="grid grid-cols-3 gap-0.5 rounded-[10px] border border-slate-900/6 bg-light-elevated p-[3px] dark:border-white/6 dark:bg-obs-elevated">
          {[
            { id: 'ALL' as const, label: `Semua (${questions.length})` },
            { id: 'UNANSWERED' as const, label: `Kosong (${stats.unanswered})` },
            { id: 'FLAGGED' as const, label: `Ragu (${stats.flagged})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`rounded-[7px] px-1.5 py-1.5 text-[11px] font-semibold transition-all ${
                statusFilter === f.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-obs-card dark:text-obs-text'
                  : 'text-slate-500 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {categories.length > 1 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                categoryFilter === 'ALL'
                  ? 'border-[#3B5BDB]/25 bg-[#3B5BDB]/10 text-brand dark:border-[#849DFF]/30 dark:bg-[#3B5BDB]/16 dark:text-brand-tint'
                  : 'border-slate-900/8 bg-light-elevated text-slate-600 hover:bg-light-hover dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover'
              }`}
            >
              Semua Kategori
            </button>
            {categories.map(([code]) => (
              <button
                key={code}
                type="button"
                onClick={() => setCategoryFilter(code)}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                  categoryFilter === code
                    ? 'border-[#3B5BDB]/25 bg-[#3B5BDB]/10 text-brand dark:border-[#849DFF]/30 dark:bg-[#3B5BDB]/16 dark:text-brand-tint'
                    : 'border-slate-900/8 bg-light-elevated text-slate-600 hover:bg-light-hover dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover'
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
                'border-slate-900/8 bg-light-elevated text-slate-600 hover:border-slate-900/20 hover:text-slate-900 dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:border-white/20 dark:hover:text-obs-text';
              if (flagged) {
                colorClass =
                  'border-amber-500/35 bg-amber-500/14 text-amber-800 hover:bg-amber-500/22 dark:border-[#F59E0B]/35 dark:bg-[#F59E0B]/14 dark:text-[#FBBF24]';
              } else if (answered) {
                colorClass =
                  'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 hover:bg-emerald-500/20 dark:border-[#10B981]/32 dark:bg-[#10B981]/14 dark:text-obs-accent-tint';
              }

              return (
                <button
                  key={q.answerId}
                  type="button"
                  onClick={() => onSelectIndex(index)}
                  aria-label={`Soal nomor ${q.displayOrder}`}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`tabular-nums-mono relative flex h-[38px] items-center justify-center rounded-[10px] border text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${colorClass} ${
                    isCurrent
                      ? 'border-brand ring-2 ring-brand text-slate-900 dark:text-obs-text'
                      : ''
                  }`}
                >
                  {q.displayOrder}
                  {flagged && answered && (
                    <span
                      title="Ditandai ragu dan sudah dijawab"
                      className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-obs-accent-tint"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-900/6 pt-3.5 text-[11.5px] text-slate-500 dark:border-white/6 dark:text-obs-text-secondary">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-emerald-500 dark:bg-obs-accent" /> Terjawab
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-amber-500 dark:bg-obs-amber" /> Ragu-ragu
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px] border border-slate-900/18 bg-light-elevated dark:border-white/20 dark:bg-obs-elevated" />{' '}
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
        Selesai &amp; Kumpulkan
      </Button>
    </div>
  );
}
