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
      ? Math.max(0, Math.min(100, Math.round((Math.max(0, session.totalScore ?? 0) / session.maxPossibleScore) * 100)))
      : 0;
  const domain = detectExamDomain(examGroup?.name, session.title);
  const iqEstimate = domain === 'TES_IQ' ? computeIqEstimate(totalCorrect, session.totalQuestions) : null;
  const utbkEstimate =
    domain === 'UTBK' ? computeUtbkScaledScore(session.totalScore ?? 0, session.maxPossibleScore) : null;

  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringPct = iqEstimate
    ? Math.max(0, Math.min(100, Math.round(((iqEstimate.estimatedIq - 70) / 70) * 100)))
    : utbkEstimate
    ? Math.max(0, Math.min(100, Math.round((utbkEstimate.scaledScore / 1000) * 100)))
    : pct;
  const ringOffset = ringCircumference * (1 - ringPct / 100);
  const ringStrokeClass =
    session.isPassed === true
      ? 'stroke-emerald-500 dark:stroke-obs-accent'
      : session.isPassed === false
      ? 'stroke-rose-500 dark:stroke-obs-danger'
      : 'stroke-brand';

  return (
    <div className="space-y-6">
      <div>
        <button
          type="button"
          onClick={() => navigate('/history')}
          className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Riwayat
        </button>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
          Hasil &amp; Analisis Ujian
        </h1>
        <p className="mt-1 text-[13.5px] text-slate-600 dark:text-obs-text-secondary">
          {session.title} · {formatDateTimeId(session.submittedAt ?? session.startedAt)}
        </p>
      </div>

      {/* Hero Scorecard with Score Ring */}
      <Card className="relative overflow-hidden rounded-[22px]">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-[2.5px] ${
            session.isPassed === true
              ? 'bg-emerald-500/65 dark:bg-obs-accent/70'
              : session.isPassed === false
              ? 'bg-rose-500/65 dark:bg-obs-danger/70'
              : 'bg-brand/65'
          }`}
        />
        <div
          aria-hidden="true"
          className="card-motif-blueprint-wide pointer-events-none absolute inset-0"
        />
        <CardContent className="relative z-10 p-6 sm:p-7">
          <div className="grid items-center gap-6 md:grid-cols-[auto_1fr_auto]">
            {/* Score Ring */}
            <div className="relative mx-auto flex h-[132px] w-[132px] shrink-0 items-center justify-center md:mx-0">
              <svg width="132" height="132" viewBox="0 0 132 132" className="-rotate-90">
                <circle
                  cx="66"
                  cy="66"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="11"
                  className="stroke-light-elevated dark:stroke-obs-elevated"
                />
                <circle
                  cx="66"
                  cy="66"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="11"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className={`${ringStrokeClass} transition-all duration-500`}
                />
              </svg>
              <div className="absolute text-center">
                <div className="tabular-nums-mono text-[26px] font-extrabold leading-none text-slate-900 dark:text-obs-text">
                  {iqEstimate
                    ? iqEstimate.estimatedIq
                    : utbkEstimate
                    ? utbkEstimate.scaledScore
                    : session.totalScore}
                </div>
                <div className="tabular-nums-mono mt-1 text-[11px] font-medium text-slate-400 dark:text-obs-text-muted">
                  {iqEstimate ? 'Est. IQ' : utbkEstimate ? '/ 1000' : `/ ${session.maxPossibleScore}`}
                </div>
              </div>
            </div>

            <div className="space-y-3 text-center md:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
                {session.isPassed === true ? (
                  <Badge variant="success" className="px-3 py-1 text-xs font-bold">
                    <CheckCircle2 className="h-3.5 w-3.5" /> LULUS PASSING GRADE
                  </Badge>
                ) : session.isPassed === false ? (
                  <Badge variant="danger" className="px-3 py-1 text-xs font-bold">
                    <XCircle className="h-3.5 w-3.5" /> BELUM MEMENUHI PASSING GRADE
                  </Badge>
                ) : (
                  <Badge variant="primary" className="px-3 py-1 text-xs font-bold">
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
                <div className="space-y-2.5">
                  <div className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
                    Estimasi Skor IQ {iqEstimate.estimatedIq}{' '}
                    <span className="tabular-nums-mono text-sm font-medium text-slate-500 dark:text-obs-text-secondary">
                      ({totalCorrect}/{session.totalQuestions} benar · {iqEstimate.accuracyPercent}%)
                    </span>
                  </div>
                  <div className="max-w-md space-y-1.5 rounded-xl border border-slate-900/8 bg-light-elevated p-3 text-left dark:border-white/8 dark:bg-obs-elevated">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-obs-text-secondary">
                        Estimasi Skor IQ (Simulasi)
                      </span>
                      <span className="font-bold text-slate-900 dark:text-obs-text">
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
                <div className="space-y-2.5">
                  <div className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
                    Skor Estimasi UTBK {utbkEstimate.scaledScore} / 1000
                  </div>
                  <div className="max-w-md space-y-1.5 rounded-xl border border-slate-900/8 bg-light-elevated p-3 text-left dark:border-white/8 dark:bg-obs-elevated">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-obs-text-secondary">
                        Skor Mentah: {session.totalScore} / {session.maxPossibleScore} ({pct}%)
                      </span>
                      <span className="font-bold text-slate-900 dark:text-obs-text">
                        {utbkEstimate.bandLabel}
                      </span>
                    </div>
                    <ProgressBar value={utbkEstimate.scaledScore} max={1000} tone={utbkEstimate.tone} />
                    <p className="pt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-obs-text-muted">
                      Estimasi skala 200–1000 berbasis akurasi latihan; UTBK resmi menggunakan pembobotan IRT nasional.
                    </p>
                  </div>
                </div>
              ) : (
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
                    {session.isPassed === true
                      ? 'Performa Sangat Baik!'
                      : session.isPassed === false
                      ? 'Terus Tingkatkan Latihanmu!'
                      : `Capaian ${pct}% (${session.totalScore} / ${session.maxPossibleScore} poin)`}
                  </h2>
                  <p className="mt-1 text-[13.5px] text-slate-600 dark:text-obs-text-secondary">
                    Skor total{' '}
                    <strong className="tabular-nums-mono font-bold text-slate-900 dark:text-obs-text">
                      {session.totalScore} / {session.maxPossibleScore}
                    </strong>{' '}
                    ({pct}%) selesai dalam {formatDurationReadable(elapsed)}.
                  </p>
                </div>
              )}

              {(session.bonusScore ?? 0) > 0 && (
                <div className="text-xs font-semibold text-emerald-700 dark:text-obs-accent-tint">
                  Skor murni <span className="tabular-nums-mono font-bold">{session.rawScore}</span> + Afirmasi SKB{' '}
                  <span className="tabular-nums-mono font-bold">+{session.bonusScore}</span> (batas atas nilai maks{' '}
                  {session.maxPossibleScore})
                </div>
              )}

              {session.cumulativePassingGrade !== undefined && session.cumulativePassingGrade !== null && (
                <div className="mx-auto max-w-md space-y-1.5 rounded-xl border border-slate-900/8 bg-light-elevated p-3 text-left dark:border-white/8 dark:bg-obs-elevated md:mx-0">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-obs-text-secondary">
                      Ambang Batas Kumulatif
                    </span>
                    <span className="tabular-nums-mono font-bold text-slate-900 dark:text-obs-text">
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

              <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-slate-600 dark:text-obs-text-secondary md:justify-start">
                <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-obs-accent-tint">
                  <CheckCircle2 className="h-4 w-4" /> <span className="tabular-nums-mono">{totalCorrect}</span> Benar / Maks
                </span>
                <span className="inline-flex items-center gap-1.5 text-rose-700 dark:text-[#FCA5A5]">
                  <XCircle className="h-4 w-4" /> <span className="tabular-nums-mono">{totalWrong}</span> Salah / Parsial
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-obs-text-muted">
                  <MinusCircle className="h-4 w-4" /> <span className="tabular-nums-mono">{totalEmpty}</span> Kosong
                </span>
                {timing.avgAnsweredSeconds !== null && (
                  <span className="inline-flex items-center gap-1.5 text-brand dark:text-brand-tint">
                    <Timer className="h-4 w-4" /> {formatDurationReadable(timing.avgAnsweredSeconds)}/soal
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row md:flex-col">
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

      {/* Passing Grade Threshold Cards per Kategori */}
      <div>
        <h2 className="mb-3 text-sm font-bold tracking-tight text-slate-900 dark:text-obs-text">
          Rincian Skor per Kategori
        </h2>
        <div
          className={`grid gap-4 ${
            session.categoryResults.length === 1
              ? 'grid-cols-1'
              : session.categoryResults.length === 2
              ? 'md:grid-cols-2'
              : 'md:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {session.categoryResults.map((cat) => {
            const tone =
              cat.isPassed === true
                ? 'success'
                : cat.isPassed === false
                ? 'danger'
                : 'primary';
            const catAvgSec = timing.avgSecondsByCategory[cat.categoryId];
            const pgDelta =
              cat.passingGrade !== null ? cat.scoreEarned - cat.passingGrade : null;

            return (
              <Card key={cat.categoryId} interactive className="relative overflow-hidden">
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${
                    cat.isPassed === true
                      ? 'bg-emerald-500/60 dark:bg-obs-accent/65'
                      : cat.isPassed === false
                      ? 'bg-rose-500/60 dark:bg-obs-danger/65'
                      : 'bg-brand/55'
                  }`}
                />
                <div
                  aria-hidden="true"
                  className="card-motif-blueprint pointer-events-none absolute inset-0"
                />
                <CardContent className="relative z-10 flex h-full flex-col justify-between space-y-3.5 p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-[13.5px] font-bold text-slate-900 dark:text-obs-text">
                          {cat.categoryName}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400 dark:text-obs-text-muted">
                          {cat.totalQuestions} soal ·{' '}
                          {cat.scoringType === 'WEIGHTED_OPTION' ? 'Bobot 1–5' : 'Standard'}
                        </div>
                      </div>
                      {cat.isPassed === true ? (
                        <Badge variant="success">Lulus</Badge>
                      ) : cat.isPassed === false ? (
                        <Badge variant="danger">Di Bawah PG</Badge>
                      ) : (
                        <Badge variant="neutral">{cat.categoryCode}</Badge>
                      )}
                    </div>

                    <div className="mt-3 flex items-baseline gap-1.5">
                      <span className="tabular-nums-mono text-3xl font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
                        {cat.scoreEarned}
                      </span>
                      <span className="tabular-nums-mono text-xs font-medium text-slate-400 dark:text-obs-text-muted">
                        / {cat.maxPossibleScore}
                        {cat.passingGrade !== null ? ` (PG: ${cat.passingGrade})` : ''}
                      </span>
                    </div>

                    <div className="mt-3">
                      <ProgressBar
                        value={cat.scoreEarned}
                        max={cat.maxPossibleScore}
                        markerValue={cat.passingGrade}
                        tone={tone}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 border-t border-slate-900/6 pt-3 text-[11.5px] dark:border-white/6">
                    {pgDelta !== null && (
                      <div
                        className={`font-semibold ${
                          pgDelta >= 0
                            ? 'text-emerald-700 dark:text-obs-accent-tint'
                            : 'text-rose-700 dark:text-[#FCA5A5]'
                        }`}
                      >
                        {pgDelta >= 0
                          ? `+${pgDelta} poin di atas ambang batas`
                          : `${pgDelta} poin dari ambang batas`}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-500 dark:text-obs-text-secondary">
                      <span>
                        {cat.scoringType === 'WEIGHTED_OPTION' ? 'Maks' : 'Benar'}:{' '}
                        <strong className="tabular-nums-mono text-slate-700 dark:text-obs-text">
                          {cat.correctCount}
                        </strong>
                      </span>
                      <span>
                        {cat.scoringType === 'WEIGHTED_OPTION' ? 'Parsial' : 'Salah'}:{' '}
                        <strong className="tabular-nums-mono text-slate-700 dark:text-obs-text">
                          {cat.wrongCount}
                        </strong>
                      </span>
                      <span>
                        Kosong:{' '}
                        <strong className="tabular-nums-mono text-slate-700 dark:text-obs-text">
                          {cat.emptyCount}
                        </strong>
                      </span>
                      {catAvgSec !== null && catAvgSec !== undefined && (
                        <span className="tabular-nums-mono ml-auto text-slate-600 dark:text-obs-text-secondary">
                          {formatDurationReadable(catAvgSec)}/soal
                        </span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Analisis Waktu Pengerjaan */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <Card interactive className="relative overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-brand/65" />
          <div aria-hidden="true" className="card-motif-stripes pointer-events-none absolute inset-0" />
          <CardContent className="relative z-10 flex items-center gap-3.5 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#3B5BDB]/10 text-brand dark:bg-[#3B5BDB]/16 dark:text-brand-tint">
              <Timer className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 dark:text-obs-text-secondary">
                Rata-rata Menjawab
              </div>
              <div className="tabular-nums-mono mt-0.5 text-base font-extrabold text-slate-900 dark:text-obs-text">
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

        <Card interactive className="relative overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-slate-400/55 dark:bg-white/25" />
          <div aria-hidden="true" className="card-motif-stripes pointer-events-none absolute inset-0" />
          <CardContent className="relative z-10 flex items-center gap-3.5 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-light-elevated text-slate-600 dark:bg-obs-elevated dark:text-obs-text-secondary">
              <Clock className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 dark:text-obs-text-secondary">
                Total Durasi Ujian
              </div>
              <div className="tabular-nums-mono mt-0.5 text-base font-extrabold text-slate-900 dark:text-obs-text">
                {formatDurationReadable(elapsed)}
              </div>
              <div className="text-[11px] text-slate-400 dark:text-obs-text-muted">
                Batas {formatDurationReadable(session.durationSeconds)}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card interactive className="relative overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-emerald-500/65 dark:bg-obs-accent/70" />
          <div aria-hidden="true" className="card-motif-stripes pointer-events-none absolute inset-0" />
          <CardContent className="relative z-10 flex items-center gap-3.5 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/11 text-emerald-600 dark:bg-[#10B981]/14 dark:text-obs-accent-tint">
              <Zap className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 dark:text-obs-text-secondary">
                Soal Tercepat
              </div>
              <div className="tabular-nums-mono mt-0.5 text-base font-extrabold text-slate-900 dark:text-obs-text">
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

        <Card interactive className="relative overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-amber-500/65 dark:bg-obs-amber/70" />
          <div aria-hidden="true" className="card-motif-stripes pointer-events-none absolute inset-0" />
          <CardContent className="relative z-10 flex items-center gap-3.5 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 dark:bg-[#F59E0B]/14 dark:text-[#FBBF24]">
              <Gauge className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 dark:text-obs-text-secondary">
                Soal Terlama
              </div>
              <div className="tabular-nums-mono mt-0.5 text-base font-extrabold text-slate-900 dark:text-obs-text">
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

      {/* Analitik Sub-Materi / Kisi-Kisi */}
      {topicAnalytics.length > 0 && (
        <Card className="relative overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-brand/50" />
          <div aria-hidden="true" className="card-motif-blueprint-wide pointer-events-none absolute inset-0" />
          <CardHeader className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-brand dark:text-brand-tint" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-obs-text">
                Analitik per Sub-Materi / Kisi-Kisi
              </h2>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-obs-text-muted">
              Diurutkan dari yang perlu paling banyak dilatih
            </span>
          </CardHeader>
          <CardContent className="relative z-10">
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
                    className="space-y-2 rounded-xl border border-slate-900/6 bg-light-elevated p-3.5 dark:border-white/6 dark:bg-obs-elevated"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-slate-900 dark:text-obs-text">
                          {item.topic}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-obs-text-muted">
                          {item.categoryCode} · {item.totalQuestions} soal ({item.correctCount} benar/maks)
                        </div>
                      </div>
                      <span className="tabular-nums-mono shrink-0 text-xs font-extrabold text-slate-800 dark:text-obs-text">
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
