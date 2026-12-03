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
  PlayCircle,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { db } from '../../db/database';
import { seedDemoPackages } from '../../db/demoSeed';
import { sessionRepo } from '../../repositories/sessionRepo';
import { reconcileExpiredSessions } from '../../services/examEngine';
import { confirmDialog } from '../../stores/useConfirmStore';
import { toast } from '../../stores/useToastStore';
import { formatCountdown, formatDateTimeId, formatDurationReadable } from '../../utils/formatTime';
import { isDemoPackage } from '../../utils/sortPackages';
import { AlertBanner } from '../../components/ui/AlertBanner';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import { ScoreTrendChart } from './ScoreTrendChart';

export function DashboardPage() {
  const navigate = useNavigate();
  const [seeding, setSeeding] = useState(false);

  const data = useLiveQuery(async () => {
    const [packages, totalQuestions, sessions] = await Promise.all([
      db.packages.orderBy('createdAt').reverse().toArray(),
      db.questions.count(),
      db.sessions.orderBy('startedAt').reverse().toArray(),
    ]);
    return { packages, totalQuestions, sessions };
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
        toast.info('Paket demo sudah tersedia', 'Kamu bisa langsung memulai latihan dari Bank Soal atau Lobby Ujian.');
      } else {
        toast.success(
          'Paket demo berhasil dimuat',
          `${res.packagesCreated} paket (${res.questionsCreated} soal CPNS SKD/SKB, UTBK-SNBT & Tes IQ) siap dicoba.`
        );
      }
    } catch (err) {
      toast.error('Gagal memuat paket demo', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setSeeding(false);
    }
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
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-slate-200 dark:bg-obs-elevated" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-200/70 dark:bg-obs-card" />
          ))}
        </div>
      </div>
    );
  }

  const { packages, totalQuestions, sessions } = data;
  const activeSession = sessions.find((s) => s.status === 'IN_PROGRESS');
  const submittedSessions = sessions.filter((s) => s.status === 'SUBMITTED');
  const recentSessions = sessions.slice(0, 5);

  const avgPercent =
    submittedSessions.length > 0
      ? Math.round(
          submittedSessions.reduce((acc, s) => {
            const pct = s.maxPossibleScore > 0 ? ((s.totalScore ?? 0) / s.maxPossibleScore) * 100 : 0;
            return acc + Math.max(0, pct);
          }, 0) / submittedSessions.length
        )
      : null;

  const isBrandNew = packages.length === 0 && sessions.length === 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-obs-text">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-obs-text-secondary">
            Latihan CBT mandiri untuk CPNS (SKD & SKB), UTBK-SNBT, Tes IQ, dan paket soal kustommu.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            icon={<FileUp className="h-4 w-4" />}
            onClick={() => navigate('/bank-soal/import')}
          >
            Import Soal
          </Button>
          <Button
            icon={<PlayCircle className="h-4 w-4" />}
            onClick={() => navigate('/exam/setup')}
            disabled={packages.length === 0}
          >
            Mulai Latihan
          </Button>
        </div>
      </div>

      {/* Resume Banner jika ada sesi aktif */}
      {activeSession && (
        <AlertBanner
          variant={activeSession.isPaused ? 'warning' : 'info'}
          title={`${activeSession.isPaused ? 'Ujian dijeda' : 'Ujian sedang berlangsung'}: ${activeSession.title}`}
          description={`Sisa waktu ${formatCountdown(activeSession.remainingSeconds)} · ${activeSession.totalQuestions} soal · Progres tersimpan otomatis.`}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => void handleCancelActiveSession(activeSession.id, activeSession.title)}
              >
                Batalkan
              </Button>
              <Button
                size="sm"
                onClick={() => navigate(`/exam/${activeSession.id}`)}
                icon={<ArrowRight className="h-4 w-4" />}
              >
                Lanjutkan Ujian
              </Button>
            </div>
          }
        />
      )}

      {/* Onboarding Card jika masih kosong */}
      {isBrandNew ? (
        <Card className="overflow-hidden border-blue-200/80 bg-gradient-to-br from-white via-white to-blue-50/70 dark:border-obs-border dark:bg-none dark:bg-obs-card">
          <CardContent className="p-6 sm:p-8">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-transparent bg-blue-100/80 px-3 py-1 text-xs font-semibold text-blue-700 dark:border-[#10B981]/30 dark:bg-[#10B981]/12 dark:text-obs-accent-tint">
              <Sparkles className="h-3.5 w-3.5" />
              Selamat datang di CBT Lab
            </div>
            <h2 className="mt-4 text-xl font-bold tracking-tight text-slate-900 dark:text-obs-text sm:text-2xl">
              Mulai simulasi ujian pertama kamu dalam hitungan detik
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-obs-text-secondary">
              Semua data soal dan riwayat ujian tersimpan aman secara lokal di perangkatmu (bisa dipakai 100% offline).
              Kamu bisa langsung mencoba <strong className="dark:text-obs-text">Paket Demo (CPNS SKD/SKB, UTBK-SNBT & Tes IQ)</strong> atau mengunggah bank soalmu sendiri dalam format <strong className="dark:text-obs-text">Excel / CSV / JSON</strong>.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                size="lg"
                loading={seeding}
                icon={<Sparkles className="h-4 w-4" />}
                onClick={handleLoadDemo}
              >
                Muat Paket Demo (CPNS, UTBK & Tes IQ)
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
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Stat Cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="flex items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-transparent bg-blue-50 text-blue-600 dark:border-obs-border dark:bg-obs-elevated dark:text-[#60A5FA]">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-obs-text-secondary">Bank Soal</div>
                  <div className="tabular-nums-mono mt-0.5 text-xl font-bold text-slate-900 dark:text-obs-text">
                    {packages.length} Paket
                  </div>
                  <div className="text-xs text-slate-500 dark:text-obs-text-muted">{totalQuestions} soal tersedia</div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-transparent bg-emerald-50 text-emerald-600 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-accent-tint">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-obs-text-secondary">Latihan Selesai</div>
                  <div className="tabular-nums-mono mt-0.5 text-xl font-bold text-slate-900 dark:text-obs-text">
                    {submittedSessions.length} Sesi
                  </div>
                  <div className="text-xs text-slate-500 dark:text-obs-text-muted">
                    {activeSession ? '1 sesi sedang berjalan' : 'Tidak ada sesi tertunda'}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-transparent bg-amber-50 text-amber-600 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-amber">
                  <TrendingUp className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-obs-text-secondary">Rata-rata Capaian</div>
                  <div className="tabular-nums-mono mt-0.5 text-xl font-bold text-slate-900 dark:text-obs-text">
                    {avgPercent !== null ? `${avgPercent}%` : '—'}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-obs-text-muted">Dari seluruh sesi selesai</div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Grafik Tren Nilai */}
          {submittedSessions.length > 0 && <ScoreTrendChart sessions={submittedSessions} />}

          {/* Paket Siap Latihan & Riwayat Terbaru */}
          <div className="grid gap-6 lg:grid-cols-5">
            {/* Paket Cepat */}
            <Card className="min-w-0 lg:col-span-2">
              <CardHeader className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-obs-text">Paket Siap Latihan</h2>
                <Link
                  to="/bank-soal"
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-obs-accent-tint dark:hover:text-emerald-300"
                >
                  Lihat semua
                </Link>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {packages.slice(0, 4).map((pkg) => {
                  const qTotal = pkg.categoryRules.reduce((sum, r) => sum + r.questionCount, 0);
                  return (
                    <div
                      key={pkg.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3 transition-colors hover:border-slate-200 dark:border-obs-border dark:bg-obs-elevated dark:hover:bg-obs-hover"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-slate-900 dark:text-obs-text">
                            {pkg.title}
                          </span>
                          {isDemoPackage(pkg) && (
                            <Badge variant="warning" className="shrink-0 px-1.5 py-0 text-[10px]">
                              DEMO
                            </Badge>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-obs-text-secondary">
                          <span>{qTotal} soal</span>
                          <span>·</span>
                          <span>{pkg.defaultDurationMinutes} mnt</span>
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
                {packages.length === 0 && (
                  <p className="text-xs text-slate-500 dark:text-obs-text-muted">Belum ada paket soal.</p>
                )}
              </CardContent>
            </Card>

            {/* Riwayat Terbaru */}
            <Card className="min-w-0 lg:col-span-3">
              <CardHeader className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-obs-text">Riwayat Latihan Terbaru</h2>
                <Link
                  to="/history"
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-obs-accent-tint dark:hover:text-emerald-300"
                >
                  Semua riwayat
                </Link>
              </CardHeader>
              <CardContent>
                {recentSessions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <History className="h-8 w-8 text-slate-300 dark:text-obs-text-disabled" />
                    <p className="mt-2 text-sm font-medium text-slate-600 dark:text-obs-text-secondary">
                      Belum ada riwayat ujian
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-obs-text-muted">
                      Mulai latihan pertamamu untuk melihat skor dan review pembahasan di sini.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-obs-border-subtle">
                    {recentSessions.map((session) => {
                      const elapsed = Math.max(0, session.durationSeconds - session.remainingSeconds);
                      return (
                        <div
                          key={session.id}
                          className="flex flex-col gap-2.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="break-words text-sm font-semibold text-slate-900 dark:text-obs-text">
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
                            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-obs-text-secondary">
                              <span>{formatDateTimeId(session.startedAt)}</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {formatDurationReadable(elapsed)}
                              </span>
                              {session.status === 'SUBMITTED' && (
                                <span className="tabular-nums-mono font-semibold text-slate-700 dark:text-obs-text">
                                  Skor {session.totalScore} / {session.maxPossibleScore}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            {session.status === 'IN_PROGRESS' ? (
                              <Button size="sm" onClick={() => navigate(`/exam/${session.id}`)}>
                                Lanjutkan
                              </Button>
                            ) : (
                              <>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => navigate(`/history/${session.id}`)}
                                >
                                  Hasil
                                </Button>
                                <Button
                                  size="sm"
                                  variant="secondary"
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
        </>
      )}
    </div>
  );
}
