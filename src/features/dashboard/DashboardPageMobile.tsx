import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  ChevronRight,
  Clock,
  FileUp,
  History,
  Play,
  Sparkles,
  Timer,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { formatCountdown, formatDateTimeId, formatDurationReadable } from '../../utils/formatTime';
import { isDemoPackage } from '../../utils/sortPackages';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ScoreTrendChart } from './ScoreTrendChart';
import type { DashboardState } from './useDashboardState';

interface DashboardPageMobileProps {
  state: DashboardState;
}

export function DashboardPageMobile({ state }: DashboardPageMobileProps) {
  const {
    loading,
    packages,
    visiblePackages,
    totalQuestions,
    activeSession,
    activeAnsweredCount,
    activePct,
    submittedSessions,
    recentSessions,
    passedCount,
    avgPercent,
    bestByDomain,
    avgSecPerQuestion,
    sessionsThisWeek,
    isBrandNew,
    hideDemoPackages,
    setHideDemoPackages,
    openDemoModal,
    goToExamSetup,
    goToImport,
    goToHistoryDetail,
    handleResumeSession,
    handleCancelActiveSession,
  } = state;

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-11 animate-pulse rounded-xl bg-slate-200/70 dark:bg-obs-card" />
        <div className="grid grid-cols-2 gap-2.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-obs-card" />
          ))}
        </div>
        <div className="h-44 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-obs-card" />
      </div>
    );
  }

  if (isBrandNew) {
    return (
      <div className="surface-card relative overflow-hidden rounded-2xl border border-slate-900/8 bg-white p-5 dark:border-white/8 dark:bg-obs-card">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-brand/65"
        />
        <div
          aria-hidden="true"
          className="card-motif-blueprint pointer-events-none absolute inset-0"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[radial-gradient(circle,rgba(59,91,219,0.12)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(59,91,219,0.20)_0%,transparent_70%)]"
        />
        <div className="relative z-10">
          <Badge variant="primary" className="px-2.5 py-0.5 text-[11px]">
            <Sparkles className="h-3 w-3" />
            Selamat datang di CBT Lab
          </Badge>
          <h1 className="mt-3 text-xl font-bold leading-snug tracking-tight text-slate-900 dark:text-obs-text">
            Mulai simulasi ujian{' '}
            <span className="font-editorial text-[1.06em] text-brand dark:text-brand-tint">
              pertamamu
            </span>
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary">
            Data tersimpan 100% lokal dan bisa dipakai offline. Coba{' '}
            <strong className="text-slate-900 dark:text-obs-text">4 Paket Demo</strong> atau import
            bank soalmu sendiri (Excel/CSV/JSON).
          </p>
          <div className="mt-5 flex flex-col gap-2.5">
            <Button
              size="lg"
              className="h-11 w-full rounded-xl text-sm"
              icon={<Sparkles className="h-4 w-4" />}
              onClick={openDemoModal}
            >
              Muat Paket Demo (CPNS, UTBK, IQ)
            </Button>
            <Button
              size="lg"
              variant="secondary"
              className="h-11 w-full rounded-xl text-sm"
              icon={<FileUp className="h-4 w-4" />}
              onClick={goToImport}
            >
              Import Soal Excel / CSV / JSON
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Compact Header with Primary Quick Action */}
      <section className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
            Dashboard
          </h1>
          <p className="truncate text-xs text-slate-500 dark:text-obs-text-secondary">
            {sessionsThisWeek > 0
              ? `${sessionsThisWeek} sesi selesai minggu ini`
              : 'Simulator latihan offline-ready'}
          </p>
        </div>
        <Button
          size="sm"
          className="h-9 shrink-0 rounded-xl px-3.5 text-xs"
          icon={<Play className="h-3.5 w-3.5" />}
          onClick={() => goToExamSetup()}
          disabled={packages.length === 0}
        >
          Mulai Latihan
        </Button>
      </section>

      {/* Active Session Priority Card */}
      {activeSession && (
        <section className="surface-card relative overflow-hidden rounded-2xl border border-amber-500/35 bg-white p-4 dark:border-[#F59E0B]/35 dark:bg-obs-card">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-amber-500 dark:bg-obs-amber" />
          <div aria-hidden="true" className="card-motif-stripes pointer-events-none absolute inset-0" />

          <div className="relative z-10 flex items-center justify-between gap-2">
            <Badge variant="warning" className="text-[11px]">
              {activeSession.isPaused ? 'Ujian Dijeda' : 'Sesi Berlangsung'}
            </Badge>
            <span className="tabular-nums-mono text-xs font-extrabold text-amber-800 dark:text-[#FBBF24]">
              {formatCountdown(activeSession.remainingSeconds)}
            </span>
          </div>

          <h2 className="relative z-10 mt-2.5 line-clamp-1 text-sm font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
            {activeSession.title}
          </h2>

          <div className="relative z-10 mt-2.5">
            <div className="mb-1 flex items-center justify-between text-[11px] font-semibold">
              <span className="text-slate-500 dark:text-obs-text-secondary">Progres</span>
              <span className="tabular-nums-mono text-slate-800 dark:text-obs-text">
                {activeAnsweredCount}/{activeSession.totalQuestions} soal ({activePct}%)
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-light-elevated dark:bg-obs-elevated">
              <div
                className="h-full rounded-full bg-brand transition-all duration-300"
                style={{ width: `${activePct}%` }}
              />
            </div>
          </div>

          <div className="relative z-10 mt-3.5 flex items-center gap-2">
            <Button
              size="sm"
              className="h-9 flex-1 rounded-xl"
              onClick={() => void handleResumeSession(activeSession, activeAnsweredCount)}
              icon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              Lanjutkan Ujian
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-9 rounded-xl px-3"
              onClick={() => void handleCancelActiveSession(activeSession.id, activeSession.title)}
            >
              Batal
            </Button>
          </div>
        </section>
      )}

      {/* 1. Score Trend Chart (Compact Mobile Version) */}
      {submittedSessions.length > 0 && (
        <section>
          <ScoreTrendChart sessions={submittedSessions} compact />
        </section>
      )}

      {/* 2. Compact 2x2 KPI Grid */}
      <section className="grid grid-cols-2 gap-2.5" aria-label="Ringkasan statistik">
        <div className="surface-card relative overflow-hidden rounded-2xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-brand/65" />
          <div aria-hidden="true" className="card-motif-stripes pointer-events-none absolute inset-0" />
          <div className="relative z-10 flex items-center justify-between gap-1">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#3B5BDB]/10 text-brand dark:bg-[#3B5BDB]/16 dark:text-brand-tint">
              <BookOpen className="h-4 w-4" />
            </span>
            <span className="tabular-nums-mono text-[10.5px] font-semibold text-slate-400 dark:text-obs-text-muted">
              {totalQuestions} soal
            </span>
          </div>
          <div className="relative z-10 mt-2.5">
            <div className="tabular-nums-mono text-lg font-extrabold leading-tight tracking-tight text-slate-900 dark:text-obs-text">
              {packages.length} Paket
            </div>
            <div className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-obs-text-secondary">
              Bank Soal
            </div>
          </div>
        </div>

        <div className="surface-card relative overflow-hidden rounded-2xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-emerald-500/65 dark:bg-obs-accent/70" />
          <div aria-hidden="true" className="card-motif-stripes pointer-events-none absolute inset-0" />
          <div className="relative z-10 flex items-center justify-between gap-1">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/11 text-emerald-600 dark:bg-[#10B981]/14 dark:text-obs-accent-tint">
              <Award className="h-4 w-4" />
            </span>
            {passedCount > 0 ? (
              <Badge variant="success" className="px-1.5 py-0 text-[10px]">
                {passedCount} lulus
              </Badge>
            ) : (
              <span className="text-[10.5px] font-medium text-slate-400 dark:text-obs-text-muted">
                Riwayat
              </span>
            )}
          </div>
          <div className="relative z-10 mt-2.5">
            <div className="tabular-nums-mono text-lg font-extrabold leading-tight tracking-tight text-slate-900 dark:text-obs-text">
              {submittedSessions.length} Sesi
            </div>
            <div className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-obs-text-secondary">
              Simulasi Selesai
            </div>
          </div>
        </div>

        <div className="surface-card relative overflow-hidden rounded-2xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-violet-500/65" />
          <div aria-hidden="true" className="card-motif-stripes pointer-events-none absolute inset-0" />
          <div className="relative z-10 flex items-center justify-between gap-1">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:bg-violet-400/14 dark:text-violet-300">
              <TrendingUp className="h-4 w-4" />
            </span>
            {avgPercent !== null && (
              <Badge variant={avgPercent >= 70 ? 'success' : 'neutral'} className="px-1.5 py-0 text-[10px]">
                {avgPercent >= 70 ? 'Baik' : 'Progres'}
              </Badge>
            )}
          </div>
          <div className="relative z-10 mt-2.5">
            <div className="tabular-nums-mono text-lg font-extrabold leading-tight tracking-tight text-slate-900 dark:text-obs-text">
              {avgPercent !== null ? `${avgPercent}%` : '—'}
            </div>
            <div className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-obs-text-secondary">
              Rata-rata Skor
            </div>
          </div>
        </div>

        <div className="surface-card relative overflow-hidden rounded-2xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-amber-500/65 dark:bg-obs-amber/70" />
          <div aria-hidden="true" className="card-motif-stripes pointer-events-none absolute inset-0" />
          <div className="relative z-10 flex items-center justify-between gap-1">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 dark:bg-[#F59E0B]/14 dark:text-[#FBBF24]">
              <Timer className="h-4 w-4" />
            </span>
            {avgSecPerQuestion !== null && (
              <Badge
                variant={avgSecPerQuestion <= 54 ? 'success' : 'warning'}
                className="px-1.5 py-0 text-[10px]"
              >
                {avgSecPerQuestion <= 54 ? 'Optimal' : 'Santai'}
              </Badge>
            )}
          </div>
          <div className="relative z-10 mt-2.5">
            <div className="tabular-nums-mono text-lg font-extrabold leading-tight tracking-tight text-slate-900 dark:text-obs-text">
              {avgSecPerQuestion !== null ? `${avgSecPerQuestion} dtk` : '—'}
            </div>
            <div className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-obs-text-secondary">
              Tempo / Soal
            </div>
          </div>
        </div>
      </section>

      {/* 4. Rekor Skor Tertinggi per Domain */}
      {bestByDomain.length > 0 && (
        <section aria-label="Rekor skor tertinggi per domain">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-500/14 text-amber-600 dark:bg-[#F59E0B]/16 dark:text-[#FBBF24]">
                <Trophy className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-obs-text">
                Rekor Skor Tertinggi
              </h2>
            </div>
            {bestByDomain.length > 1 && (
              <span className="text-[11px] font-semibold text-slate-400 dark:text-obs-text-muted">
                Geser →
              </span>
            )}
          </div>

          <div
            className={
              bestByDomain.length === 1
                ? 'grid grid-cols-1'
                : 'no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1'
            }
          >
            {bestByDomain.map((rec) => (
              <button
                key={rec.domain}
                type="button"
                onClick={() => goToHistoryDetail(rec.session.id)}
                className={`surface-card relative flex flex-col justify-between gap-2.5 overflow-hidden rounded-2xl border border-amber-500/20 bg-white p-3.5 text-left transition-transform active:scale-[0.985] dark:border-[#F59E0B]/22 dark:bg-obs-card ${
                  bestByDomain.length === 1
                    ? 'w-full'
                    : 'w-[72vw] max-w-[248px] shrink-0 snap-start'
                }`}
              >
                <div
                  aria-hidden="true"
                  className="card-motif-record-glow pointer-events-none absolute inset-0"
                />
                <Trophy
                  aria-hidden="true"
                  strokeWidth={1.35}
                  className="pointer-events-none absolute -bottom-4 -right-2 h-24 w-24 -rotate-12 text-amber-500/[0.09] dark:text-[#FBBF24]/[0.11]"
                />

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-full border border-brand/20 bg-brand/10 px-2 py-0.5 text-[10.5px] font-bold text-brand dark:border-brand/35 dark:bg-brand/16 dark:text-brand-tint">
                    {rec.domainLabel}
                  </span>
                  {rec.session.isPassed === true ? (
                    <Badge variant="success" className="px-1.5 py-0 text-[10px]">
                      Lulus PG
                    </Badge>
                  ) : (
                    <span className="tabular-nums-mono text-[11px] font-bold text-emerald-600 dark:text-obs-accent-tint">
                      {rec.percent}%
                    </span>
                  )}
                </div>

                <div className="relative z-10">
                  <div className="flex items-baseline gap-1.5">
                    <span className="tabular-nums-mono text-xl font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
                      {rec.score}
                    </span>
                    <span className="tabular-nums-mono text-xs font-semibold text-slate-400 dark:text-obs-text-muted">
                      / {rec.maxScore}
                    </span>
                    <span className="tabular-nums-mono ml-auto text-xs font-bold text-emerald-600 dark:text-obs-accent-tint">
                      {rec.percent}%
                    </span>
                  </div>
                  <div className="mt-0.5 truncate text-xs font-semibold text-slate-600 dark:text-obs-text-secondary">
                    {rec.session.title}
                  </div>
                </div>

                <div className="relative z-10 flex items-center justify-between gap-2 border-t border-slate-900/6 pt-2 text-[10.5px] text-slate-400 dark:border-white/6 dark:text-obs-text-muted">
                  <span>Terbaik dari {rec.attemptCount} sesi</span>
                  <span className="inline-flex items-center gap-0.5 font-semibold text-brand dark:text-brand-tint">
                    Scorecard <ChevronRight className="h-3 w-3" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Paket Siap Latihan — Horizontal Swipe Carousel */}
      <section>
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-obs-text">
            Paket Siap Latihan
          </h2>
          <Link
            to="/bank-soal"
            className="text-xs font-semibold text-brand hover:text-brand-hover dark:text-brand-tint"
          >
            Semua →
          </Link>
        </div>

        {visiblePackages.length > 0 ? (
          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-2.5 overflow-x-auto px-4 pb-1">
            {visiblePackages.slice(0, 5).map((pkg) => {
              const qTotal = pkg.categoryRules.reduce((sum, r) => sum + r.questionCount, 0);
              return (
                <div
                  key={pkg.id}
                  className="surface-card relative flex w-[76vw] max-w-[264px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-2xl border border-slate-900/8 bg-white p-3.5 dark:border-white/8 dark:bg-obs-card"
                >
                  <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-brand/45" />
                  <div aria-hidden="true" className="card-motif-blueprint pointer-events-none absolute inset-0" />
                  <div className="relative z-10">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="line-clamp-2 text-[13.5px] font-bold leading-snug text-slate-900 dark:text-obs-text">
                        {pkg.title}
                      </h3>
                      {isDemoPackage(pkg) && (
                        <Badge variant="warning" className="shrink-0 px-1.5 py-0 text-[10px]">
                          DEMO
                        </Badge>
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-slate-500 dark:text-obs-text-secondary">
                      <span className="tabular-nums-mono">{qTotal} soal</span>
                      <span>·</span>
                      <span className="tabular-nums-mono">{pkg.defaultDurationMinutes} menit</span>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant="secondary"
                    className="relative z-10 mt-3 h-8 w-full rounded-xl text-xs"
                    onClick={() => goToExamSetup(pkg.id)}
                  >
                    Mulai Paket
                  </Button>
                </div>
              );
            })}
          </div>
        ) : (
          <Card className="rounded-2xl p-4 text-center text-xs text-slate-500 dark:text-obs-text-muted">
            <p>
              {hideDemoPackages && packages.length > 0
                ? 'Paket demo sedang disembunyikan.'
                : 'Belum ada paket soal.'}
            </p>
            {hideDemoPackages && packages.length > 0 && (
              <button
                type="button"
                onClick={() => setHideDemoPackages(false)}
                className="mt-1.5 font-semibold text-brand hover:underline dark:text-brand-tint"
              >
                Tampilkan Paket Demo
              </button>
            )}
          </Card>
        )}
      </section>

      {/* Riwayat Terbaru — Compact Tap-to-Open List */}
      <section>
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-obs-text">
            Riwayat Terbaru
          </h2>
          <Link
            to="/history"
            className="text-xs font-semibold text-brand hover:text-brand-hover dark:text-brand-tint"
          >
            Laporan →
          </Link>
        </div>

        <Card className="relative overflow-hidden rounded-2xl">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-emerald-500/45 dark:bg-obs-accent/50"
          />
          <div
            aria-hidden="true"
            className="card-motif-blueprint pointer-events-none absolute inset-0"
          />
          {recentSessions.length === 0 ? (
            <div className="relative z-10 flex flex-col items-center justify-center px-4 py-7 text-center">
              <History className="h-7 w-7 text-slate-300 dark:text-obs-text-disabled" />
              <p className="mt-2 text-xs font-semibold text-slate-600 dark:text-obs-text-secondary">
                Belum ada riwayat ujian
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-obs-text-muted">
                Mulai latihan pertamamu untuk melihat skor dan pembahasan di sini.
              </p>
            </div>
          ) : (
            <div className="relative z-10 divide-y divide-slate-900/6 dark:divide-white/6">
              {recentSessions.map((session) => {
                const elapsed = Math.max(0, session.durationSeconds - session.remainingSeconds);
                const isInProgress = session.status === 'IN_PROGRESS';

                return (
                  <button
                    key={session.id}
                    type="button"
                    onClick={() => {
                      if (isInProgress) {
                        void handleResumeSession(
                          session,
                          session.id === activeSession?.id ? activeAnsweredCount : undefined
                        );
                      } else {
                        goToHistoryDetail(session.id);
                      }
                    }}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors active:bg-light-elevated/80 dark:active:bg-obs-elevated/70"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[13px] font-bold text-slate-900 dark:text-obs-text">
                          {session.title}
                        </span>
                        {isInProgress ? (
                          <Badge variant="warning" className="shrink-0 px-1.5 py-0 text-[10px]">
                            Aktif
                          </Badge>
                        ) : session.isPassed === true ? (
                          <Badge variant="success" className="shrink-0 px-1.5 py-0 text-[10px]">
                            Lulus
                          </Badge>
                        ) : session.isPassed === false ? (
                          <Badge variant="danger" className="shrink-0 px-1.5 py-0 text-[10px]">
                            Belum
                          </Badge>
                        ) : null}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500 dark:text-obs-text-secondary">
                        <span className="truncate">{formatDateTimeId(session.startedAt)}</span>
                        <span className="inline-flex shrink-0 items-center gap-0.5">
                          <Clock className="h-3 w-3" />
                          {formatDurationReadable(elapsed)}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {isInProgress ? (
                        <span className="text-xs font-bold text-brand dark:text-brand-tint">
                          Lanjut
                        </span>
                      ) : (
                        <span className="tabular-nums-mono text-xs font-extrabold text-slate-800 dark:text-obs-text">
                          {session.totalScore}
                          <span className="font-medium text-slate-400 dark:text-obs-text-muted">
                            /{session.maxPossibleScore}
                          </span>
                        </span>
                      )}
                      <ChevronRight className="h-4 w-4 text-slate-400 dark:text-obs-text-muted" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
