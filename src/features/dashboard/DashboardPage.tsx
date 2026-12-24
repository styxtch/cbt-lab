import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowRight,
  Award,
  BookOpen,
  Clock,
  FileUp,
  History,
  Play,
  Sparkles,
  Timer,
  TrendingUp,
} from 'lucide-react';
import { db } from '../../db/database';
import type { ExamSession } from '../../db/types';
import { seedDemoPackages } from '../../db/demoSeed';
import { sessionRepo } from '../../repositories/sessionRepo';
import { reconcileExpiredSessions } from '../../services/examEngine';
import { confirmDialog } from '../../stores/useConfirmStore';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { toast } from '../../stores/useToastStore';
import { confirmResumeSession, type ResumeExamRouteState } from '../../utils/confirmResumeSession';
import { formatCountdown, formatDateTimeId, formatDurationReadable } from '../../utils/formatTime';
import { isDemoPackage, sortPackages } from '../../utils/sortPackages';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import { ScoreTrendChart } from './ScoreTrendChart';

export function DashboardPage() {
  const navigate = useNavigate();
  const [seeding, setSeeding] = useState(false);
  const hideDemoPackages = usePreferencesStore((s) => s.hideDemoPackages);
  const setHideDemoPackages = usePreferencesStore((s) => s.setHideDemoPackages);

  const data = useLiveQuery(async () => {
    const [packages, totalQuestions, sessions] = await Promise.all([
      db.packages.orderBy('createdAt').reverse().toArray(),
      db.questions.count(),
      db.sessions.orderBy('startedAt').reverse().toArray(),
    ]);

    const active = sessions.find((s) => s.status === 'IN_PROGRESS') ?? null;
    let activeAnsweredCount = 0;
    if (active) {
      const answers = await db.sessionAnswers.where('sessionId').equals(active.id).toArray();
      activeAnsweredCount = answers.filter((a) => a.selectedOptionLabel !== null).length;
    }

    return { packages, totalQuestions, sessions, activeAnsweredCount };
  }, []);

  useEffect(() => {
    void reconcileExpiredSessions().then((expired) => {
      if (expired.length > 0) {
        toast.info(
          `${expired.length} sesi ujian selesai otomatis`,
          'Waktu ujian habis saat aplikasi ditutup. Hasilnya sudah tersimpan di Riwayat.'
        );
      }
    });
  }, []);

  const handleLoadDemo = async () => {
    setSeeding(true);
    try {
      const res = await seedDemoPackages();
      if (res.alreadyExists) {
        toast.info(
          'Paket demo sudah tersedia',
          'Kamu bisa langsung memulai latihan dari Bank Soal atau Lobby Ujian.'
        );
      } else {
        toast.success(
          'Paket demo berhasil dimuat',
          `${res.packagesCreated} paket (${res.questionsCreated} soal CPNS SKD/SKB, UTBK-SNBT & Tes IQ) siap dicoba.`
        );
      }
    } catch (err) {
      toast.error(
        'Gagal memuat paket demo',
        err instanceof Error ? err.message : 'Terjadi kesalahan.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleResumeSession = async (session: ExamSession, knownAnsweredCount?: number) => {
    const ok = await confirmResumeSession(session, knownAnsweredCount);
    if (!ok) return;
    const state: ResumeExamRouteState = {
      showCountdown: true,
      countdownMode: 'RESUME',
      autoResumeAfterCountdown: true,
    };
    navigate(`/exam/${session.id}`, { state });
  };

  const handleCancelActiveSession = async (sessionId: string, title: string) => {
    const ok = await confirmDialog({
      title: 'Batalkan Sesi Berlangsung?',
      description: `Sesi "${title}" yang belum selesai akan dihapus permanen dan tidak masuk riwayat.`,
      variant: 'danger',
      confirmText: 'Ya, Batalkan Sesi',
      cancelText: 'Simpan Sesi',
    });
    if (!ok) return;
    await sessionRepo.deleteSession(sessionId);
    toast.success('Sesi tertunda dibatalkan');
  };

  if (!data) {
    return (
      <div className="space-y-5">
        <div className="h-52 animate-pulse rounded-[22px] bg-slate-200/70 dark:bg-obs-card" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-[18px] bg-slate-200/70 dark:bg-obs-card" />
          ))}
        </div>
      </div>
    );
  }

  const { packages, totalQuestions, sessions, activeAnsweredCount } = data;
  const visiblePackages = sortPackages(
    hideDemoPackages ? packages.filter((p) => !isDemoPackage(p)) : packages,
    'newest'
  );
  const activeSession = sessions.find((s) => s.status === 'IN_PROGRESS');
  const submittedSessions = sessions.filter((s) => s.status === 'SUBMITTED');
  const recentSessions = sessions.slice(0, 4);

  const passedCount = submittedSessions.filter((s) => s.isPassed === true).length;

  const avgPercent =
    submittedSessions.length > 0
      ? Math.round(
          submittedSessions.reduce((acc, s) => {
            const pct = s.maxPossibleScore > 0 ? ((s.totalScore ?? 0) / s.maxPossibleScore) * 100 : 0;
            return acc + Math.max(0, pct);
          }, 0) / submittedSessions.length
        )
      : null;

  const bestSession =
    submittedSessions.length > 0
      ? submittedSessions.reduce((best, cur) => {
          const bestPct = best.maxPossibleScore > 0 ? (best.totalScore ?? 0) / best.maxPossibleScore : 0;
          const curPct = cur.maxPossibleScore > 0 ? (cur.totalScore ?? 0) / cur.maxPossibleScore : 0;
          return curPct > bestPct ? cur : best;
        }, submittedSessions[0])
      : null;

  const avgSecPerQuestion = (() => {
    if (submittedSessions.length === 0) return null;
    let totalElapsed = 0;
    let totalQ = 0;
    for (const s of submittedSessions) {
      const elapsed = Math.max(0, s.durationSeconds - s.remainingSeconds);
      if (s.totalQuestions > 0) {
        totalElapsed += elapsed;
        totalQ += s.totalQuestions;
      }
    }
    return totalQ > 0 ? Math.round(totalElapsed / totalQ) : null;
  })();

  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const sessionsThisWeek = submittedSessions.filter(
    (s) => (s.submittedAt ?? s.startedAt) >= weekAgo
  ).length;

  const isBrandNew = packages.length === 0 && sessions.length === 0;

  if (isBrandNew) {
    return (
      <div className="space-y-6">
        <div className="relative overflow-hidden rounded-[22px] border border-slate-900/8 bg-white/90 p-7 backdrop-blur-md surface-card dark:border-white/8 dark:bg-obs-card/88 sm:p-9">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(59,91,219,0.11)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(59,91,219,0.18)_0%,transparent_70%)]"
          />
          <div className="relative z-10">
            <Badge variant="primary" className="px-3 py-1">
              <Sparkles className="h-3.5 w-3.5" />
              Selamat datang di CBT Lab
            </Badge>
            <h1 className="mt-4 max-w-2xl text-2xl font-bold tracking-tight text-slate-900 dark:text-obs-text sm:text-3xl">
              Mulai simulasi ujian{' '}
              <span className="font-editorial text-[1.08em] text-brand dark:text-brand-tint">
                pertama kamu
              </span>{' '}
              dalam hitungan detik
            </h1>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-obs-text-secondary">
              Semua data soal dan riwayat ujian tersimpan aman secara lokal di perangkatmu (bisa dipakai 100% offline).
              Kamu bisa langsung mencoba{' '}
              <strong className="font-semibold text-slate-900 dark:text-obs-text">
                Paket Demo (CPNS SKD/SKB, UTBK-SNBT &amp; Tes IQ)
              </strong>{' '}
              atau mengunggah bank soalmu sendiri dalam format{' '}
              <strong className="font-semibold text-slate-900 dark:text-obs-text">
                Excel / CSV / JSON
              </strong>
              .
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                size="lg"
                loading={seeding}
                icon={<Sparkles className="h-4 w-4" />}
                onClick={handleLoadDemo}
              >
                Muat Paket Demo (CPNS, UTBK &amp; Tes IQ)
              </Button>
              <Button
                size="lg"
                variant="secondary"
                icon={<FileUp className="h-4 w-4" />}
                onClick={() => navigate('/bank-soal/import')}
              >
                Import Soal Excel / CSV / JSON
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activePct =
    activeSession && activeSession.totalQuestions > 0
      ? Math.round((activeAnsweredCount / activeSession.totalQuestions) * 100)
      : 0;

  return (
    <div className="space-y-5">
      {/* Hero Bento Row */}
      <div className={`grid gap-4 ${activeSession ? 'lg:grid-cols-12' : ''}`}>
        {/* Harmonized Hero Welcome Card */}
        <div
          className={`relative flex min-h-[210px] flex-col justify-between overflow-hidden rounded-[22px] border border-slate-900/8 bg-white/90 p-6 backdrop-blur-md surface-card dark:border-white/8 dark:bg-obs-card/88 sm:p-7 ${
            activeSession ? 'lg:col-span-7' : ''
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-14 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(59,91,219,0.10)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(59,91,219,0.16)_0%,transparent_70%)]"
          />

          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3B5BDB]/25 bg-[#3B5BDB]/10 px-3 py-1 text-[11.5px] font-bold text-brand dark:border-[#849DFF]/30 dark:bg-[#3B5BDB]/16 dark:text-brand-tint">
              <Sparkles className="h-3.5 w-3.5" />
              {sessionsThisWeek > 0
                ? `Progres Mingguan · ${sessionsThisWeek} Sesi Selesai`
                : 'Simulator Latihan CBT · Offline-Ready'}
            </span>
            <h1 className="mt-3.5 max-w-lg text-2xl font-bold leading-snug tracking-tight text-slate-900 dark:text-obs-text sm:text-[27px]">
              Siapkan simulasi ujianmu dengan{' '}
              <span className="font-editorial text-[1.09em] text-brand dark:text-brand-tint">
                fokus maksimal
              </span>
            </h1>
            <p className="mt-2 max-w-lg text-[13.5px] leading-relaxed text-slate-600 dark:text-obs-text-secondary">
              Latihan mandiri untuk CPNS SKD/SKB, UTBK-SNBT, Tes IQ, dan bank soal kustom—data tersimpan lokal &amp; tetap jalan tanpa internet.
            </p>
          </div>

          <div className="relative z-10 mt-5 flex flex-wrap items-center gap-2.5">
            <Button
              icon={<Play className="h-4 w-4" />}
              onClick={() => navigate('/exam/setup')}
              disabled={packages.length === 0}
            >
              Mulai Latihan Baru
            </Button>
            <Button
              variant="secondary"
              icon={<FileUp className="h-4 w-4" />}
              onClick={() => navigate('/bank-soal/import')}
            >
              Import Soal
            </Button>
          </div>
        </div>

        {/* Active Session Bento Card */}
        {activeSession && (
          <div className="relative flex flex-col justify-between overflow-hidden rounded-[22px] border border-amber-500/30 bg-white p-6 surface-card dark:border-[#F59E0B]/32 dark:bg-obs-card lg:col-span-5">
            <div className="absolute inset-x-0 top-0 h-[3px] bg-amber-500 dark:bg-obs-amber" />

            <div>
              <div className="flex items-center justify-between gap-2">
                <Badge variant="warning">
                  {activeSession.isPaused ? 'Ujian Dijeda' : 'Sesi Berlangsung'}
                </Badge>
                <span className="tabular-nums-mono text-[13px] font-bold text-amber-800 dark:text-[#FBBF24]">
                  {formatCountdown(activeSession.remainingSeconds)} tersisa
                </span>
              </div>

              <h2 className="mt-3.5 line-clamp-2 text-[17px] font-extrabold leading-snug tracking-tight text-slate-900 dark:text-obs-text">
                {activeSession.title}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-obs-text-secondary">
                {activeSession.totalQuestions} soal · Progres tersimpan otomatis
              </p>

              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between text-[11.5px] font-semibold">
                  <span className="text-slate-500 dark:text-obs-text-secondary">Progres Pengerjaan</span>
                  <span className="tabular-nums-mono text-slate-900 dark:text-obs-text">
                    {activeAnsweredCount} / {activeSession.totalQuestions} soal
                  </span>
                </div>
                <div className="h-[7px] overflow-hidden rounded-full bg-light-elevated dark:bg-obs-elevated">
                  <div
                    className="h-full rounded-full bg-brand transition-all duration-300"
                    style={{ width: `${activePct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2">
              <Button
                className="flex-1"
                onClick={() => void handleResumeSession(activeSession, activeAnsweredCount)}
                icon={<ArrowRight className="h-4 w-4" />}
              >
                Lanjutkan Ujian
              </Button>
              <Button
                variant="ghost"
                size="md"
                onClick={() => void handleCancelActiveSession(activeSession.id, activeSession.title)}
              >
                Batalkan
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* 4 KPI Bento Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card interactive>
          <CardContent className="flex flex-col gap-3 p-[18px] sm:p-5">
            <div className="flex items-center justify-between">
              <div className="flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-[#3B5BDB]/10 text-brand dark:bg-[#3B5BDB]/16 dark:text-brand-tint">
                <BookOpen className="h-[19px] w-[19px]" />
              </div>
              <Badge variant="neutral">Lokal</Badge>
            </div>
            <div>
              <div className="tabular-nums-mono text-2xl font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
                {packages.length} Paket
              </div>
              <div className="mt-0.5 text-xs font-semibold text-slate-600 dark:text-obs-text-secondary">
                Bank Soal Tersedia
              </div>
              <div className="mt-0.5 text-[11.5px] text-slate-400 dark:text-obs-text-muted">
                {totalQuestions} butir soal siap latih
              </div>
            </div>
          </CardContent>
        </Card>

        <Card interactive>
          <CardContent className="flex flex-col gap-3 p-[18px] sm:p-5">
            <div className="flex items-center justify-between">
              <div className="flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-emerald-500/11 text-emerald-600 dark:bg-[#10B981]/14 dark:text-obs-accent-tint">
                <Award className="h-[19px] w-[19px]" />
              </div>
              {sessionsThisWeek > 0 ? (
                <Badge variant="success">+{sessionsThisWeek} minggu ini</Badge>
              ) : (
                <Badge variant="neutral">Riwayat</Badge>
              )}
            </div>
            <div>
              <div className="tabular-nums-mono text-2xl font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
                {submittedSessions.length} Sesi
              </div>
              <div className="mt-0.5 text-xs font-semibold text-slate-600 dark:text-obs-text-secondary">
                Simulasi Selesai
              </div>
              <div className="mt-0.5 text-[11.5px] text-slate-400 dark:text-obs-text-muted">
                {passedCount > 0
                  ? `${passedCount} sesi lulus passing grade`
                  : activeSession
                  ? '1 sesi sedang berjalan'
                  : 'Belum ada sesi selesai'}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card interactive>
          <CardContent className="flex flex-col gap-3 p-[18px] sm:p-5">
            <div className="flex items-center justify-between">
              <div className="flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:bg-violet-400/14 dark:text-violet-300">
                <TrendingUp className="h-[19px] w-[19px]" />
              </div>
              {avgPercent !== null ? (
                <Badge variant={avgPercent >= 70 ? 'success' : 'neutral'}>
                  {avgPercent >= 70 ? 'Baik' : 'Progres'}
                </Badge>
              ) : (
                <Badge variant="neutral">—</Badge>
              )}
            </div>
            <div>
              <div className="tabular-nums-mono text-2xl font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
                {avgPercent !== null ? `${avgPercent}%` : '—'}
              </div>
              <div className="mt-0.5 text-xs font-semibold text-slate-600 dark:text-obs-text-secondary">
                Rata-rata Capaian
              </div>
              <div className="mt-0.5 text-[11.5px] text-slate-400 dark:text-obs-text-muted">
                {bestSession
                  ? `Skor tertinggi: ${bestSession.totalScore} / ${bestSession.maxPossibleScore}`
                  : 'Dari seluruh sesi selesai'}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card interactive>
          <CardContent className="flex flex-col gap-3 p-[18px] sm:p-5">
            <div className="flex items-center justify-between">
              <div className="flex h-[38px] w-[38px] items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 dark:bg-[#F59E0B]/14 dark:text-[#FBBF24]">
                <Timer className="h-[19px] w-[19px]" />
              </div>
              {avgSecPerQuestion !== null ? (
                <Badge variant={avgSecPerQuestion <= 54 ? 'success' : 'warning'}>
                  {avgSecPerQuestion <= 54 ? 'Optimal' : 'Santai'}
                </Badge>
              ) : (
                <Badge variant="neutral">Tempo</Badge>
              )}
            </div>
            <div>
              <div className="tabular-nums-mono text-2xl font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
                {avgSecPerQuestion !== null ? `${avgSecPerQuestion} dtk` : '—'}
              </div>
              <div className="mt-0.5 text-xs font-semibold text-slate-600 dark:text-obs-text-secondary">
                Kecepatan Jawab
              </div>
              <div className="mt-0.5 text-[11.5px] text-slate-400 dark:text-obs-text-muted">
                Target ideal CAT: &lt; 54 dtk/soal
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid: Chart (Left) + Quick Packages & Recent History (Right) */}
      <div className={`grid gap-5 ${submittedSessions.length > 0 ? 'lg:grid-cols-12' : 'lg:grid-cols-2'}`}>
        {submittedSessions.length > 0 && (
          <div className="min-w-0 lg:col-span-7">
            <ScoreTrendChart sessions={submittedSessions} />
          </div>
        )}

        <div
          className={`flex min-w-0 flex-col gap-5 ${
            submittedSessions.length > 0 ? 'lg:col-span-5' : 'lg:col-span-2 lg:grid lg:grid-cols-2'
          }`}
        >
          {/* Paket Siap Latihan */}
          <Card className="min-w-0">
            <CardHeader className="flex items-center justify-between">
              <h2 className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-obs-text">
                Paket Siap Latihan
              </h2>
              <Link
                to="/bank-soal"
                className="text-xs font-semibold text-brand hover:text-brand-hover dark:text-brand-tint dark:hover:text-white"
              >
                Semua
              </Link>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {visiblePackages.slice(0, 3).map((pkg) => {
                const qTotal = pkg.categoryRules.reduce((sum, r) => sum + r.questionCount, 0);
                return (
                  <div
                    key={pkg.id}
                    className="flex items-center justify-between gap-3 rounded-[14px] border border-transparent bg-light-elevated px-3.5 py-3 transition-colors hover:border-slate-900/12 hover:bg-light-hover dark:bg-obs-elevated dark:hover:border-white/12 dark:hover:bg-obs-hover"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[13.5px] font-bold text-slate-900 dark:text-obs-text">
                          {pkg.title}
                        </span>
                        {isDemoPackage(pkg) && (
                          <Badge variant="warning" className="shrink-0 px-1.5 py-0 text-[10px]">
                            DEMO
                          </Badge>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-obs-text-secondary">
                        <span className="tabular-nums-mono">{qTotal} soal</span>
                        <span>·</span>
                        <span className="tabular-nums-mono">{pkg.defaultDurationMinutes} menit</span>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      className="shrink-0"
                      onClick={() => navigate(`/exam/setup?packageId=${pkg.id}`)}
                    >
                      Mulai
                    </Button>
                  </div>
                );
              })}
              {visiblePackages.length === 0 && (
                <div className="py-4 text-center text-xs text-slate-500 dark:text-obs-text-muted">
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
                </div>
              )}
            </CardContent>
          </Card>

          {/* Riwayat Terbaru */}
          <Card className="min-w-0">
            <CardHeader className="flex items-center justify-between">
              <h2 className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-obs-text">
                Riwayat Terbaru
              </h2>
              <Link
                to="/history"
                className="text-xs font-semibold text-brand hover:text-brand-hover dark:text-brand-tint dark:hover:text-white"
              >
                Laporan
              </Link>
            </CardHeader>
            <CardContent>
              {recentSessions.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <History className="h-8 w-8 text-slate-300 dark:text-obs-text-disabled" />
                  <p className="mt-2 text-sm font-semibold text-slate-600 dark:text-obs-text-secondary">
                    Belum ada riwayat ujian
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-obs-text-muted">
                    Mulai latihan pertamamu untuk melihat skor dan analisis pembahasan di sini.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-900/6 dark:divide-white/6">
                  {recentSessions.map((session) => {
                    const elapsed = Math.max(0, session.durationSeconds - session.remainingSeconds);
                    return (
                      <div
                        key={session.id}
                        className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-[13.5px] font-bold text-slate-900 dark:text-obs-text">
                              {session.title}
                            </span>
                            {session.status === 'IN_PROGRESS' ? (
                              <Badge variant="warning">Berlangsung</Badge>
                            ) : session.isPassed === true ? (
                              <Badge variant="success">Lulus</Badge>
                            ) : session.isPassed === false ? (
                              <Badge variant="danger">Belum Lulus</Badge>
                            ) : (
                              <Badge variant="primary">Selesai</Badge>
                            )}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-obs-text-secondary">
                            <span>{formatDateTimeId(session.startedAt)}</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatDurationReadable(elapsed)}
                            </span>
                            {session.status === 'SUBMITTED' && (
                              <span className="tabular-nums-mono font-bold text-slate-800 dark:text-obs-text">
                                {session.totalScore} / {session.maxPossibleScore}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {session.status === 'IN_PROGRESS' ? (
                            <Button
                              size="sm"
                              onClick={() =>
                                void handleResumeSession(
                                  session,
                                  session.id === activeSession?.id ? activeAnsweredCount : undefined
                                )
                              }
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
                                variant="ghost"
                                onClick={() => navigate(`/history/${session.id}/review`)}
                              >
                                Review
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
