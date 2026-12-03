import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft,
  Award,
  BookOpenCheck,
  Brain,
  CheckCircle2,
  Clock,
  Gauge,
  GraduationCap,
  MinusCircle,
  RotateCcw,
  ShieldCheck,
  Target,
  Timer,
  XCircle,
  Zap,
} from 'lucide-react';
import { detectExamDomain } from '../../constants/examCatalog';
import { db } from '../../db/database';
import {
  computeIqEstimate,
  computeTimingAnalytics,
  computeTopicAnalytics,
  computeUtbkScaledScore,
} from '../../services/scoringEngine';
import { formatDateTimeId, formatDurationReadable } from '../../utils/formatTime';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { ProgressBar } from '../../components/ui/ProgressBar';

export function ScorecardPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();

  const data = useLiveQuery(async () => {
    if (!sessionId) return null;
    const session = await db.sessions.get(sessionId);
    if (!session) return { session: null, answers: [], packageExists: false, examGroup: undefined };
    const [answers, pkg, examGroup] = await Promise.all([
      db.sessionAnswers
        .where('[sessionId+displayOrder]')
        .between([sessionId, 0], [sessionId, Number.MAX_SAFE_INTEGER])
        .toArray(),
      session.packageId ? db.packages.get(session.packageId) : Promise.resolve(undefined),
      db.examGroups.get(session.examGroupId),
    ]);
    return { session, answers, packageExists: Boolean(pkg), examGroup };
  }, [sessionId]);

  if (data === undefined) {
    return <div className="h-64 animate-pulse rounded-xl bg-slate-200/70 dark:bg-obs-card" />;
  }

  if (!data || !data.session) {
    return (
      <EmptyState
        icon={<Award className="h-6 w-6" />}
        title="Hasil ujian tidak ditemukan"
        description="Sesi yang kamu cari mungkin sudah dihapus dari riwayat."
        action={<Button onClick={() => navigate('/history')}>Kembali ke Riwayat</Button>}
      />
    );
  }

  const { session, answers, packageExists, examGroup } = data;

  if (session.status === 'IN_PROGRESS') {
    return (
      <EmptyState
        icon={<Clock className="h-6 w-6" />}
        title="Ujian belum diselesaikan"
        description="Sesi ini masih berstatus berlangsung. Lanjutkan pengerjaan atau kumpulkan untuk melihat skor."
        action={<Button onClick={() => navigate(`/exam/${session.id}`)}>Lanjutkan Ujian</Button>}
      />
    );
  }

  const elapsed = Math.max(0, session.durationSeconds - session.remainingSeconds);
  const timing = computeTimingAnalytics(answers, elapsed);
  const topicAnalytics = computeTopicAnalytics(answers);
  const totalCorrect = session.categoryResults.reduce((s, c) => s + c.correctCount, 0);
  const totalWrong = session.categoryResults.reduce((s, c) => s + c.wrongCount, 0);
  const totalEmpty = session.categoryResults.reduce((s, c) => s + c.emptyCount, 0);
  const pct =
    session.maxPossibleScore > 0
      ? Math.round((Math.max(0, session.totalScore ?? 0) / session.maxPossibleScore) * 100)
      : 0;
  const domain = detectExamDomain(examGroup?.name, session.title);
  const iqEstimate = domain === 'TES_IQ' ? computeIqEstimate(totalCorrect, session.totalQuestions) : null;
  const utbkEstimate =
    domain === 'UTBK' ? computeUtbkScaledScore(session.totalScore ?? 0, session.maxPossibleScore) : null;

  return (
    <div className="space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate('/history')}
          className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Riwayat
        </button>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-obs-text">
          Hasil Ujian
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-obs-text-secondary">
          {session.title} · {formatDateTimeId(session.submittedAt ?? session.startedAt)}
        </p>
      </div>

      {/* Hero Scorecard */}
      <Card className="overflow-hidden">
        <CardContent className="p-6 sm:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {session.isPassed === true ? (
                  <Badge variant="success" className="px-3 py-1 text-xs font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" /> LULUS PASSING GRADE
                  </Badge>
                ) : session.isPassed === false ? (
                  <Badge variant="danger" className="px-3 py-1 text-xs font-semibold">
                    <XCircle className="h-3.5 w-3.5" /> BELUM MEMENUHI PASSING GRADE
                  </Badge>
                ) : (
                  <Badge variant="primary" className="px-3 py-1 text-xs font-semibold">
                    <Award className="h-3.5 w-3.5" /> UJIAN SELESAI
                  </Badge>
                )}
                {session.formationPresetLabel && (
                  <Badge variant="neutral" className="px-2.5 py-1 text-xs">
                    <ShieldCheck className="h-3.5 w-3.5" /> {session.formationPresetLabel}
                  </Badge>
                )}
                {iqEstimate && (
                  <Badge variant={iqEstimate.tone} className="px-2.5 py-1 text-xs font-semibold">
                    <Brain className="h-3.5 w-3.5" /> {iqEstimate.classification}
                  </Badge>
                )}
                {utbkEstimate && (
                  <Badge variant={utbkEstimate.tone} className="px-2.5 py-1 text-xs font-semibold">
                    <GraduationCap className="h-3.5 w-3.5" /> {utbkEstimate.bandLabel}
                  </Badge>
                )}
              </div>

              {iqEstimate ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span className="tabular-nums-mono text-4xl font-extrabold tracking-tight text-slate-900 dark:text-obs-text sm:text-5xl">
                      IQ {iqEstimate.estimatedIq}
                    </span>
                    <span className="tabular-nums-mono text-sm font-medium text-slate-500 dark:text-obs-text-secondary">
                      ({totalCorrect}/{session.totalQuestions} benar · {iqEstimate.accuracyPercent}%)
                    </span>
                  </div>
                  <div className="max-w-md space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-obs-border dark:bg-obs-elevated">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-obs-text-secondary">
                        Estimasi Skor IQ (Simulasi)
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-obs-text">
                        {iqEstimate.classification}
                      </span>
                    </div>
                    <ProgressBar
                      value={Math.max(0, iqEstimate.estimatedIq - 70)}
                      max={70}
                      markerValue={30}
                      markerLabel="Rata-rata (IQ 100)"
                      tone={iqEstimate.tone === 'neutral' ? 'primary' : iqEstimate.tone}
                    />
                    <div className="flex justify-between text-[10px] text-slate-400 dark:text-obs-text-muted">
                      <span>70</span>
                      <span>100 (Rata-rata)</span>
                      <span>140</span>
                    </div>
                    <p className="pt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-obs-text-muted">
                      Estimasi simulasi latihan berdasarkan akurasi jawaban, bukan asesmen psikometri klinis resmi.
                    </p>
                  </div>
                </div>
              ) : utbkEstimate ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span className="tabular-nums-mono text-4xl font-extrabold tracking-tight text-slate-900 dark:text-obs-text sm:text-5xl">
                      {utbkEstimate.scaledScore}
                    </span>
                    <span className="tabular-nums-mono text-lg font-medium text-slate-400 dark:text-obs-text-muted">
                      / 1000 (estimasi UTBK)
                    </span>
                  </div>
                  <div className="max-w-md space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-obs-border dark:bg-obs-elevated">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-obs-text-secondary">
                        Skor Mentah: {session.totalScore} / {session.maxPossibleScore} ({pct}%)
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-obs-text">
                        {utbkEstimate.bandLabel}
                      </span>
                    </div>
                    <ProgressBar
                      value={utbkEstimate.scaledScore}
                      max={1000}
                      tone={utbkEstimate.tone}
                    />
                    <p className="pt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-obs-text-muted">
                      Estimasi skala 200–1000 berbasis akurasi latihan; UTBK resmi menggunakan pembobotan IRT nasional.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="tabular-nums-mono text-4xl font-extrabold tracking-tight text-slate-900 dark:text-obs-text sm:text-5xl">
                    {session.totalScore}
                  </span>
                  <span className="tabular-nums-mono text-lg font-medium text-slate-400 dark:text-obs-text-muted">
                    / {session.maxPossibleScore} poin ({pct}%)
                  </span>
                </div>
              )}

              {(session.bonusScore ?? 0) > 0 && (
                <div className="text-xs font-medium text-emerald-700 dark:text-obs-accent-tint">
                  Skor murni <span className="tabular-nums-mono font-semibold">{session.rawScore}</span> + Afirmasi SKB{' '}
                  <span className="tabular-nums-mono font-semibold">+{session.bonusScore}</span> (batas atas nilai maks {session.maxPossibleScore})
                </div>
              )}

              {session.cumulativePassingGrade !== undefined && session.cumulativePassingGrade !== null && (
                <div className="max-w-md space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-obs-border dark:bg-obs-elevated">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-obs-text-secondary">
                      Ambang Batas Kumulatif
                    </span>
                    <span className="tabular-nums-mono font-semibold text-slate-900 dark:text-obs-text">
                      {session.totalScore} / Target {session.cumulativePassingGrade}{' '}
                      {session.cumulativePassed ? '✓' : '✗'}
                    </span>
                  </div>
                  <ProgressBar
                    value={session.totalScore ?? 0}
                    max={session.maxPossibleScore}
                    markerValue={session.cumulativePassingGrade}
                    tone={session.cumulativePassed ? 'success' : 'danger'}
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600 dark:text-obs-text-secondary">
                <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-obs-accent-tint">
                  <CheckCircle2 className="h-4 w-4" /> {totalCorrect} Benar / Maks
                </span>
                <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-[#FCA5A5]">
                  <XCircle className="h-4 w-4" /> {totalWrong} Salah / Parsial
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-obs-text-muted">
                  <MinusCircle className="h-4 w-4" /> {totalEmpty} Kosong
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4" /> {formatDurationReadable(elapsed)}
                </span>
                {timing.avgAnsweredSeconds !== null && (
                  <span className="inline-flex items-center gap-1.5 text-blue-600 dark:text-[#60A5FA]">
                    <Timer className="h-4 w-4" /> Rata-rata {formatDurationReadable(timing.avgAnsweredSeconds)}/soal
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button
                size="lg"
                icon={<BookOpenCheck className="h-4 w-4" />}
                onClick={() => navigate(`/history/${session.id}/review`)}
              >
                Review Pembahasan
              </Button>
              <Button
                size="lg"
                variant="secondary"
                icon={<RotateCcw className="h-4 w-4" />}
                onClick={() =>
                  navigate(
                    packageExists && session.packageId
                      ? `/exam/setup?packageId=${session.packageId}`
                      : '/exam/setup'
                  )
                }
              >
                {packageExists ? 'Ulangi Paket' : 'Latihan Lagi'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Analisis Waktu Pengerjaan */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3.5 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-transparent bg-blue-50 text-blue-600 dark:border-obs-border dark:bg-obs-elevated dark:text-[#60A5FA]">
              <Timer className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 dark:text-obs-text-secondary">
                Rata-rata Menjawab
              </div>
              <div className="tabular-nums-mono mt-0.5 text-base font-bold text-slate-900 dark:text-obs-text">
                {timing.avgAnsweredSeconds !== null
                  ? `${formatDurationReadable(timing.avgAnsweredSeconds)} / soal`
                  : '—'}
              </div>
              <div className="text-[11px] text-slate-400 dark:text-obs-text-muted">
                Dari {timing.answeredCount} soal terjawab
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-3.5 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-transparent bg-slate-100 text-slate-600 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary">
              <Clock className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 dark:text-obs-text-secondary">
                Total Durasi Ujian
              </div>
              <div className="tabular-nums-mono mt-0.5 text-base font-bold text-slate-900 dark:text-obs-text">
                {formatDurationReadable(elapsed)}
              </div>
              <div className="text-[11px] text-slate-400 dark:text-obs-text-muted">
                Batas {formatDurationReadable(session.durationSeconds)}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-3.5 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-transparent bg-emerald-50 text-emerald-600 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-accent-tint">
              <Zap className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 dark:text-obs-text-secondary">
                Soal Tercepat
              </div>
              <div className="tabular-nums-mono mt-0.5 text-base font-bold text-slate-900 dark:text-obs-text">
                {timing.fastestAnswered
                  ? formatDurationReadable(timing.fastestAnswered.seconds)
                  : '—'}
              </div>
              <div className="text-[11px] text-slate-400 dark:text-obs-text-muted">
                {timing.fastestAnswered ? `Soal No. ${timing.fastestAnswered.displayOrder}` : 'Belum tercatat'}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-3.5 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-transparent bg-amber-50 text-amber-600 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-amber">
              <Gauge className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 dark:text-obs-text-secondary">
                Soal Terlama
              </div>
              <div className="tabular-nums-mono mt-0.5 text-base font-bold text-slate-900 dark:text-obs-text">
                {timing.slowestAnswered
                  ? formatDurationReadable(timing.slowestAnswered.seconds)
                  : '—'}
              </div>
              <div className="text-[11px] text-slate-400 dark:text-obs-text-muted">
                {timing.slowestAnswered ? `Soal No. ${timing.slowestAnswered.displayOrder}` : 'Belum tercatat'}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Breakdown Per Kategori */}
      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-obs-text">
            Rincian Skor per Kategori
          </h2>
        </CardHeader>
        <CardContent className="space-y-4">
          {session.categoryResults.map((cat) => {
            const tone =
              cat.isPassed === true
                ? 'success'
                : cat.isPassed === false
                ? 'danger'
                : 'primary';
            const catAvgSec = timing.avgSecondsByCategory[cat.categoryId];

            return (
              <div
                key={cat.categoryId}
                className="space-y-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-obs-border dark:bg-obs-elevated"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-obs-text">
                      {cat.categoryName}
                    </span>
                    <Badge variant="neutral">
                      {cat.scoringType === 'WEIGHTED_OPTION' ? 'Bobot 1–5' : 'Standard'}
                    </Badge>
                    {cat.isPassed === true && <Badge variant="success">Lulus PG</Badge>}
                    {cat.isPassed === false && <Badge variant="danger">Di Bawah PG</Badge>}
                  </div>
                  <div className="tabular-nums-mono text-sm font-bold text-slate-900 dark:text-obs-text">
                    {cat.scoreEarned}{' '}
                    <span className="font-normal text-slate-400 dark:text-obs-text-muted">
                      / {cat.maxPossibleScore}
                    </span>
                  </div>
                </div>

                <ProgressBar
                  value={cat.scoreEarned}
                  max={cat.maxPossibleScore}
                  markerValue={cat.passingGrade}
                  tone={tone}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-obs-text-secondary">
                  <div className="flex flex-wrap items-center gap-3">
                    <span>Total: {cat.totalQuestions} soal</span>
                    <span>
                      {cat.scoringType === 'WEIGHTED_OPTION' ? 'Poin Maks' : 'Benar'}: {cat.correctCount}
                    </span>
                    <span>
                      {cat.scoringType === 'WEIGHTED_OPTION' ? 'Parsial' : 'Salah'}: {cat.wrongCount}
                    </span>
                    <span>Kosong: {cat.emptyCount}</span>
                    {catAvgSec !== null && catAvgSec !== undefined && (
                      <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-obs-text">
                        <Timer className="h-3.5 w-3.5 text-slate-400 dark:text-obs-accent-tint" />
                        Rata-rata {formatDurationReadable(catAvgSec)}/soal
                      </span>
                    )}
                  </div>
                  {cat.passingGrade !== null && (
                    <span className="tabular-nums-mono font-medium text-slate-700 dark:text-obs-text">
                      Target Passing Grade: {cat.passingGrade}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Analitik Sub-Materi / Kisi-Kisi */}
      {topicAnalytics.length > 0 && (
        <Card>
          <CardHeader className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-blue-600 dark:text-obs-accent-tint" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-obs-text">
                Analitik per Sub-Materi / Kisi-Kisi
              </h2>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-obs-text-muted">
              Diurutkan dari yang perlu paling banyak dilatih
            </span>
          </CardHeader>
          <CardContent>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {topicAnalytics.map((item) => {
                const tone =
                  item.accuracyPercent >= 80
                    ? 'success'
                    : item.accuracyPercent >= 50
                    ? 'warning'
                    : 'danger';
                return (
                  <div
                    key={`${item.categoryCode}-${item.topic}`}
                    className="space-y-2 rounded-lg border border-slate-100 bg-slate-50/70 p-3 dark:border-obs-border dark:bg-obs-elevated"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-900 dark:text-obs-text">
                          {item.topic}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-obs-text-muted">
                          {item.categoryCode} · {item.totalQuestions} soal ({item.correctCount} benar/maks)
                        </div>
                      </div>
                      <span className="tabular-nums-mono shrink-0 text-xs font-bold text-slate-800 dark:text-obs-text">
                        {item.accuracyPercent}%
                      </span>
                    </div>
                    <ProgressBar value={item.scoreEarned} max={item.maxScore} tone={tone} />
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
