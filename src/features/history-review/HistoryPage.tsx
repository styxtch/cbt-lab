import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowRight,
  BookOpenCheck,
  Clock,
  History,
  PlayCircle,
  Search,
  Trash2,
} from 'lucide-react';
import { db } from '../../db/database';
import type { ExamSession } from '../../db/types';
import { useIsMobile } from '../../hooks/useIsMobile';
import { sessionRepo } from '../../repositories/sessionRepo';
import { reconcileExpiredSessions } from '../../services/examEngine';
import { confirmDialog } from '../../stores/useConfirmStore';
import { toast } from '../../stores/useToastStore';
import { confirmResumeSession, type ResumeExamRouteState } from '../../utils/confirmResumeSession';
import { formatDateTimeId, formatDurationReadable } from '../../utils/formatTime';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Pagination } from '../../components/ui/Pagination';
import { HistoryMobileView } from './HistoryMobileView';

type FilterStatus = 'ALL' | 'SUBMITTED' | 'IN_PROGRESS';
const HISTORY_PAGE_SIZE = 8;

export function HistoryPage() {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const sessions = useLiveQuery(
    () => db.sessions.orderBy('startedAt').reverse().toArray(),
    []
  );

  useEffect(() => {
    void reconcileExpiredSessions().then((expired) => {
      if (expired.length > 0) {
        toast.info(
          `${expired.length} sesi diselesaikan otomatis`,
          'Waktu ujian habis saat aplikasi ditutup.'
        );
      }
    });
  }, []);

  const filtered = useMemo(() => {
    const list = sessions ?? [];
    const q = search.trim().toLowerCase();
    return list.filter((s) => {
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.categoryResults.some((c) => c.categoryName.toLowerCase().includes(q))
      );
    });
  }, [sessions, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / HISTORY_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedHistory = useMemo(
    () => filtered.slice((safePage - 1) * HISTORY_PAGE_SIZE, safePage * HISTORY_PAGE_SIZE),
    [filtered, safePage]
  );

  const handleResume = async (session: ExamSession) => {
    const ok = await confirmResumeSession(session);
    if (!ok) return;
    const state: ResumeExamRouteState = {
      showCountdown: true,
      countdownMode: 'RESUME',
      autoResumeAfterCountdown: true,
    };
    navigate(`/exam/${session.id}`, { state });
  };

  const handleDelete = async (sessionId: string, title: string, startedAt: number) => {
    const ok = await confirmDialog({
      title: 'Hapus Riwayat Ujian?',
      description: `Riwayat "${title}" (${formatDateTimeId(startedAt)}) beserta seluruh rekaman jawaban dan review-nya akan dihapus permanen.`,
      variant: 'danger',
      confirmText: 'Ya, Hapus Riwayat',
      cancelText: 'Batal',
    });
    if (!ok) return;

    try {
      await sessionRepo.deleteSession(sessionId);
      toast.success('Riwayat ujian dihapus');
    } catch (err) {
      toast.error('Gagal menghapus riwayat', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  if (isMobile) {
    return (
      <HistoryMobileView
        sessions={sessions}
        filtered={filtered}
        paginatedHistory={paginatedHistory}
        statusFilter={statusFilter}
        search={search}
        safePage={safePage}
        pageSize={HISTORY_PAGE_SIZE}
        onStatusFilterChange={(status) => {
          setStatusFilter(status);
          setPage(1);
        }}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        onPageChange={setPage}
        onGoToSetup={() => navigate('/exam/setup')}
        onGoToScorecard={(id) => navigate(`/history/${id}`)}
        onGoToReview={(id) => navigate(`/history/${id}/review`)}
        onResume={(s) => void handleResume(s)}
        onDelete={(id, title, startedAt) => void handleDelete(id, title, startedAt)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-obs-text">Riwayat Ujian</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-obs-text-secondary">
            Lihat hasil ujian sebelumnya, pantau kelulusan passing grade, dan buka review pembahasan lengkap.
          </p>
        </div>
        <div className="shrink-0">
          <Button icon={<PlayCircle className="h-4 w-4" />} onClick={() => navigate('/exam/setup')}>
            Latihan Baru
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'ALL' as const, label: `Semua (${sessions?.length ?? 0})` },
            {
              id: 'SUBMITTED' as const,
              label: `Selesai (${(sessions ?? []).filter((s) => s.status === 'SUBMITTED').length})`,
            },
            {
              id: 'IN_PROGRESS' as const,
              label: `Berlangsung (${(sessions ?? []).filter((s) => s.status === 'IN_PROGRESS').length})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatusFilter(tab.id);
                setPage(1);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === tab.id
                  ? 'bg-brand text-white'
                  : 'border border-slate-900/10 bg-white text-slate-600 hover:bg-light-elevated dark:border-white/10 dark:bg-obs-card dark:text-obs-text-secondary dark:hover:bg-obs-elevated dark:hover:text-obs-text'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-obs-text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari judul atau kategori..."
            className="h-10 w-full rounded-[11px] border border-slate-900/10 bg-white pl-9 pr-3 text-sm placeholder:text-slate-400 shadow-xs focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 dark:border-white/10 dark:bg-obs-card dark:text-obs-text dark:placeholder:text-obs-text-muted dark:shadow-none dark:focus:border-brand"
          />
        </div>
      </div>

      {!sessions ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-200/70 dark:bg-obs-card" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" />}
          title={search || statusFilter !== 'ALL' ? 'Tidak ada riwayat yang cocok' : 'Belum ada riwayat ujian'}
          description={
            search || statusFilter !== 'ALL'
              ? 'Ubah filter atau kata kunci pencarianmu.'
              : 'Kerjakan simulasi tryout pertamamu untuk mulai mencatat progres dan membuka review jawaban benar.'
          }
          action={
            !search &&
            statusFilter === 'ALL' && (
              <Button icon={<PlayCircle className="h-4 w-4" />} onClick={() => navigate('/exam/setup')}>
                Mulai Latihan Sekarang
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {paginatedHistory.map((session) => {
            const elapsed = Math.max(0, session.durationSeconds - session.remainingSeconds);
            const pct =
              session.maxPossibleScore > 0 && session.totalScore !== null
                ? Math.round((Math.max(0, session.totalScore) / session.maxPossibleScore) * 100)
                : 0;

            const topBarClass =
              session.status === 'IN_PROGRESS'
                ? 'bg-amber-500/75 dark:bg-obs-amber/80'
                : session.isPassed === true
                ? 'bg-emerald-500/55 dark:bg-obs-accent/60'
                : session.isPassed === false
                ? 'bg-rose-500/55 dark:bg-obs-danger/60'
                : 'bg-brand/55';

            return (
              <Card key={session.id} interactive className="relative overflow-hidden">
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${topBarClass}`}
                />
                <div
                  aria-hidden="true"
                  className="card-motif-blueprint-wide pointer-events-none absolute inset-0"
                />
                <CardContent className="relative z-10 flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words text-base font-semibold text-slate-900 dark:text-obs-text">
                        {session.title}
                      </h3>
                      {session.status === 'IN_PROGRESS' ? (
                        <Badge variant="warning">Sedang Berlangsung</Badge>
                      ) : session.isPassed === true ? (
                        <Badge variant="success">Lulus Passing Grade</Badge>
                      ) : session.isPassed === false ? (
                        <Badge variant="danger">Belum Lulus PG</Badge>
                      ) : (
                        <Badge variant="primary">Selesai</Badge>
                      )}
                      <Badge variant="neutral">
                        {session.mode === 'PACKAGE' ? 'Paket' : 'Custom'}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-obs-text-secondary">
                      <span>{formatDateTimeId(session.startedAt)}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {formatDurationReadable(elapsed)}
                      </span>
                      <span>{session.totalQuestions} soal</span>
                    </div>

                    {session.status === 'SUBMITTED' && session.categoryResults.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {session.categoryResults.map((cat) => (
                          <span
                            key={cat.categoryId}
                            className={`tabular-nums-mono inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${
                              cat.isPassed === true
                                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-700 dark:border-[#10B981]/30 dark:bg-[#10B981]/12 dark:text-obs-accent-tint'
                                : cat.isPassed === false
                                ? 'border-rose-200 bg-rose-50/70 text-rose-700 dark:border-[#EF4444]/30 dark:bg-[#EF4444]/12 dark:text-[#FCA5A5]'
                                : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary'
                            }`}
                          >
                            <span>{cat.categoryCode}:</span>
                            <strong>{cat.scoreEarned}</strong>
                            {cat.passingGrade !== null && (
                              <span className="opacity-70">/{cat.passingGrade}</span>
                            )}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0 dark:border-obs-border-subtle">
                    {session.status === 'SUBMITTED' && (
                      <div className="text-left sm:text-right">
                        <div className="tabular-nums-mono text-lg font-bold text-slate-900 dark:text-obs-text">
                          {session.totalScore}
                          <span className="text-xs font-normal text-slate-400 dark:text-obs-text-muted">
                            /{session.maxPossibleScore}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-obs-text-muted">{pct}% capaian</div>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5">
                      {session.status === 'IN_PROGRESS' ? (
                        <Button
                          size="sm"
                          icon={<ArrowRight className="h-3.5 w-3.5" />}
                          onClick={() => void handleResume(session)}
                        >
                          Lanjutkan
                        </Button>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => navigate(`/history/${session.id}`)}
                          >
                            Hasil
                          </Button>
                          <Button
                            size="sm"
                            icon={<BookOpenCheck className="h-3.5 w-3.5" />}
                            onClick={() => navigate(`/history/${session.id}/review`)}
                          >
                            Review
                          </Button>
                        </>
                      )}
                      <button
                        type="button"
                        title="Hapus riwayat"
                        onClick={() => handleDelete(session.id, session.title, session.startedAt)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:text-obs-text-muted dark:hover:bg-[#EF4444]/12 dark:hover:text-obs-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}

          <Pagination
            currentPage={safePage}
            totalItems={filtered.length}
            pageSize={HISTORY_PAGE_SIZE}
            onPageChange={setPage}
            itemLabel="riwayat"
          />
        </div>
      )}
    </div>
  );
}
