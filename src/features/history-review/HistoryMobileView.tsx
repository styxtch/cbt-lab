import {
  ArrowRight,
  BookOpenCheck,
  Clock,
  History,
  PlayCircle,
  Search,
  Trash2,
} from 'lucide-react';
import type { ExamSession } from '../../db/types';
import { formatDateTimeId, formatDurationReadable } from '../../utils/formatTime';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';

type FilterStatus = 'ALL' | 'SUBMITTED' | 'IN_PROGRESS';

interface HistoryMobileViewProps {
  sessions: ExamSession[] | undefined;
  filtered: ExamSession[];
  paginatedHistory: ExamSession[];
  statusFilter: FilterStatus;
  search: string;
  safePage: number;
  pageSize: number;
  onStatusFilterChange: (status: FilterStatus) => void;
  onSearchChange: (value: string) => void;
  onPageChange: (page: number) => void;
  onGoToSetup: () => void;
  onGoToScorecard: (sessionId: string) => void;
  onGoToReview: (sessionId: string) => void;
  onResume: (session: ExamSession) => void;
  onDelete: (sessionId: string, title: string, startedAt: number) => void;
}

export function HistoryMobileView({
  sessions,
  filtered,
  paginatedHistory,
  statusFilter,
  search,
  safePage,
  pageSize,
  onStatusFilterChange,
  onSearchChange,
  onPageChange,
  onGoToSetup,
  onGoToScorecard,
  onGoToReview,
  onResume,
  onDelete,
}: HistoryMobileViewProps) {
  const totalCount = sessions?.length ?? 0;
  const submittedCount = (sessions ?? []).filter((s) => s.status === 'SUBMITTED').length;
  const activeCount = (sessions ?? []).filter((s) => s.status === 'IN_PROGRESS').length;

  return (
    <div className="space-y-3.5">
      {/* Compact 1-Row Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
            Riwayat Ujian
          </h1>
          <p className="text-xs text-slate-500 dark:text-obs-text-secondary">
            {submittedCount} selesai · {activeCount} berlangsung
          </p>
        </div>
        <Button
          size="sm"
          className="h-9 rounded-xl px-3 text-xs"
          icon={<PlayCircle className="h-3.5 w-3.5" />}
          onClick={onGoToSetup}
        >
          Latihan
        </Button>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-obs-text-muted" />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari judul atau kategori..."
          className="h-10 w-full rounded-xl border border-slate-900/10 bg-white pl-9 pr-3 text-sm placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 dark:border-white/10 dark:bg-obs-card dark:text-obs-text dark:placeholder:text-obs-text-muted"
        />
      </div>

      {/* Segmented Status Bar */}
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-900/8 bg-light-elevated p-1 dark:border-white/8 dark:bg-obs-elevated">
        {[
          { id: 'ALL' as const, label: `Semua (${totalCount})` },
          { id: 'SUBMITTED' as const, label: `Selesai (${submittedCount})` },
          { id: 'IN_PROGRESS' as const, label: `Aktif (${activeCount})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onStatusFilterChange(tab.id)}
            className={`rounded-lg px-2 py-1.5 text-[11.5px] font-semibold transition-all ${
              statusFilter === tab.id
                ? 'bg-white text-slate-900 shadow-xs dark:bg-obs-card dark:text-obs-text'
                : 'text-slate-500 dark:text-obs-text-secondary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* History List */}
      {!sessions ? (
        <div className="space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-obs-card" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" />}
          title={search || statusFilter !== 'ALL' ? 'Tidak ada riwayat cocok' : 'Belum ada riwayat ujian'}
          description={
            search || statusFilter !== 'ALL'
              ? 'Ubah filter atau kata kunci pencarianmu.'
              : 'Kerjakan simulasi tryout pertamamu untuk mencatat skor dan pembahasan.'
          }
          action={
            !search &&
            statusFilter === 'ALL' && (
              <Button icon={<PlayCircle className="h-4 w-4" />} onClick={onGoToSetup}>
                Mulai Latihan Sekarang
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-2.5">
          {paginatedHistory.map((session) => {
            const elapsed = Math.max(0, session.durationSeconds - session.remainingSeconds);
            const pct =
              session.maxPossibleScore > 0 && session.totalScore !== null
                ? Math.round((Math.max(0, session.totalScore) / session.maxPossibleScore) * 100)
                : 0;
            const isActive = session.status === 'IN_PROGRESS';

            return (
              <div
                key={session.id}
                className="surface-card rounded-2xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card"
              >
                {/* Top: Title + Score */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isActive ? (
                        <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                          Berlangsung
                        </Badge>
                      ) : session.isPassed === true ? (
                        <Badge variant="success" className="px-1.5 py-0 text-[10px]">
                          Lulus PG
                        </Badge>
                      ) : session.isPassed === false ? (
                        <Badge variant="danger" className="px-1.5 py-0 text-[10px]">
                          Belum PG
                        </Badge>
                      ) : (
                        <Badge variant="primary" className="px-1.5 py-0 text-[10px]">
                          Selesai
                        </Badge>
                      )}
                      <span className="text-[10.5px] font-medium text-slate-400 dark:text-obs-text-muted">
                        {session.mode === 'PACKAGE' ? 'Paket' : 'Custom'}
                      </span>
                    </div>

                    <h3 className="mt-1.5 line-clamp-2 text-[14px] font-bold leading-snug text-slate-900 dark:text-obs-text">
                      {session.title}
                    </h3>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-obs-text-secondary">
                      <span>{formatDateTimeId(session.startedAt)}</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Clock className="h-3 w-3" />
                        {formatDurationReadable(elapsed)}
                      </span>
                      <span>{session.totalQuestions} soal</span>
                    </div>
                  </div>

                  {!isActive && (
                    <div className="shrink-0 text-right">
                      <div className="tabular-nums-mono text-base font-extrabold leading-tight text-slate-900 dark:text-obs-text">
                        {session.totalScore}
                        <span className="text-[11px] font-medium text-slate-400 dark:text-obs-text-muted">
                          /{session.maxPossibleScore}
                        </span>
                      </div>
                      <div className="tabular-nums-mono text-[10.5px] font-semibold text-brand dark:text-brand-tint">
                        {pct}%
                      </div>
                    </div>
                  )}
                </div>

                {/* Compact Scrollable Category Score Chips */}
                {!isActive && session.categoryResults.length > 0 && (
                  <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
                    {session.categoryResults.map((cat) => (
                      <span
                        key={cat.categoryId}
                        className={`tabular-nums-mono inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-medium ${
                          cat.isPassed === true
                            ? 'border-emerald-200 bg-emerald-50/70 text-emerald-700 dark:border-[#10B981]/30 dark:bg-[#10B981]/12 dark:text-obs-accent-tint'
                            : cat.isPassed === false
                              ? 'border-rose-200 bg-rose-50/70 text-rose-700 dark:border-[#EF4444]/30 dark:bg-[#EF4444]/12 dark:text-[#FCA5A5]'
                              : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary'
                        }`}
                      >
                        <span>{cat.categoryCode}</span>
                        <strong>{cat.scoreEarned}</strong>
                        {cat.passingGrade !== null && (
                          <span className="opacity-70">/{cat.passingGrade}</span>
                        )}
                      </span>
                    ))}
                  </div>
                )}

                {/* Bottom Action Row */}
                <div className="mt-3 flex items-center gap-2 border-t border-slate-900/6 pt-2.5 dark:border-white/6">
                  {isActive ? (
                    <Button
                      size="sm"
                      className="h-8 flex-1 rounded-xl text-xs"
                      icon={<ArrowRight className="h-3.5 w-3.5" />}
                      onClick={() => onResume(session)}
                    >
                      Lanjutkan Ujian
                    </Button>
                  ) : (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-8 flex-1 rounded-xl text-xs"
                        onClick={() => onGoToScorecard(session.id)}
                      >
                        Hasil
                      </Button>
                      <Button
                        size="sm"
                        className="h-8 flex-1 rounded-xl text-xs"
                        icon={<BookOpenCheck className="h-3.5 w-3.5" />}
                        onClick={() => onGoToReview(session.id)}
                      >
                        Review
                      </Button>
                    </>
                  )}
                  <button
                    type="button"
                    aria-label={`Hapus riwayat ${session.title}`}
                    onClick={() => onDelete(session.id, session.title, session.startedAt)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-900/8 text-slate-400 active:bg-rose-50 active:text-rose-600 dark:border-white/8 dark:text-obs-text-muted dark:active:bg-[#EF4444]/12 dark:active:text-obs-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}

          <Pagination
            currentPage={safePage}
            totalItems={filtered.length}
            pageSize={pageSize}
            onPageChange={onPageChange}
            itemLabel="riwayat"
          />
        </div>
      )}
    </div>
  );
}
