import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  LayoutGrid,
  Lightbulb,
  MinusCircle,
  Star,
  Timer,
  X,
  XCircle,
} from 'lucide-react';
import { db } from '../../db/database';
import type { SessionAnswer } from '../../db/types';
import { useAnimatedPresence } from '../../hooks/useAnimatedPresence';
import { useIsMobile } from '../../hooks/useIsMobile';
import { usePreferencesStore } from '../../stores/usePreferencesStore';
import { formatDurationReadable } from '../../utils/formatTime';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { QuestionImage } from '../../components/ui/QuestionImage';
import { RichMathText } from '../../components/ui/RichMathText';
import { ReviewMobileView } from './ReviewMobileView';

type ReviewFilter = 'ALL' | 'WRONG' | 'EMPTY' | 'FLAGGED';

const DISPLAY_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

function getAnswerOutcome(answer: SessionAnswer): 'CORRECT' | 'PARTIAL' | 'WRONG' | 'EMPTY' {
  if (!answer.selectedOptionLabel) return 'EMPTY';
  if (answer.questionSnapshot.scoringType === 'WEIGHTED_OPTION') {
    return answer.isCorrect ? 'CORRECT' : 'PARTIAL';
  }
  return answer.isCorrect ? 'CORRECT' : 'WRONG';
}

export function ReviewPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const fontSize = usePreferencesStore((s) => s.fontSize);

  const [filter, setFilter] = useState<ReviewFilter>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [activeAnswerId, setActiveAnswerId] = useState<string>('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerPresence = useAnimatedPresence(drawerOpen, 300);

  const data = useLiveQuery(async () => {
    if (!sessionId) return null;
    const [session, answers] = await Promise.all([
      db.sessions.get(sessionId),
      db.sessionAnswers
        .where('[sessionId+displayOrder]')
        .between([sessionId, 0], [sessionId, Number.MAX_SAFE_INTEGER])
        .toArray(),
    ]);
    return { session: session ?? null, answers };
  }, [sessionId]);

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of data?.answers ?? []) {
      if (!map.has(a.questionSnapshot.categoryCode)) {
        map.set(a.questionSnapshot.categoryCode, a.questionSnapshot.categoryName);
      }
    }
    return Array.from(map.entries());
  }, [data?.answers]);

  const filteredAnswers = useMemo(() => {
    return (data?.answers ?? []).filter((a) => {
      if (categoryFilter !== 'ALL' && a.questionSnapshot.categoryCode !== categoryFilter) {
        return false;
      }
      const outcome = getAnswerOutcome(a);
      if (filter === 'WRONG') return outcome === 'WRONG' || outcome === 'PARTIAL';
      if (filter === 'EMPTY') return outcome === 'EMPTY';
      if (filter === 'FLAGGED') return a.isFlagged;
      return true;
    });
  }, [data?.answers, filter, categoryFilter]);

  const currentIdx = useMemo(() => {
    if (filteredAnswers.length === 0) return -1;
    const found = filteredAnswers.findIndex((a) => a.id === activeAnswerId);
    return found >= 0 ? found : 0;
  }, [filteredAnswers, activeAnswerId]);

  const currentAnswer = currentIdx >= 0 ? filteredAnswers[currentIdx] : null;

  useEffect(() => {
    if (filteredAnswers.length > 0 && currentIdx === 0 && activeAnswerId !== filteredAnswers[0].id) {
      setActiveAnswerId(filteredAnswers[0].id);
    }
  }, [filteredAnswers, currentIdx, activeAnswerId]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (filteredAnswers.length === 0) return;
      if (e.key === 'ArrowRight' && currentIdx < filteredAnswers.length - 1) {
        e.preventDefault();
        setActiveAnswerId(filteredAnswers[currentIdx + 1].id);
      } else if (e.key === 'ArrowLeft' && currentIdx > 0) {
        e.preventDefault();
        setActiveAnswerId(filteredAnswers[currentIdx - 1].id);
      } else if (e.key === 'Escape' && drawerOpen) {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [filteredAnswers, currentIdx, drawerOpen]);

  if (data === undefined) {
    return <div className="h-64 animate-pulse rounded-xl bg-slate-200/70 dark:bg-obs-card" />;
  }

  if (!data || !data.session) {
    return (
      <EmptyState
        icon={<XCircle className="h-6 w-6" />}
        title="Sesi review tidak ditemukan"
        description="Riwayat ujian mungkin sudah dihapus."
        action={<Button onClick={() => navigate('/history')}>Kembali ke Riwayat</Button>}
      />
    );
  }

  const { session, answers } = data;

  if (session.status !== 'SUBMITTED') {
    return (
      <EmptyState
        icon={<Flag className="h-6 w-6" />}
        title="Review belum tersedia"
        description="Selesaikan dan kumpulkan ujian terlebih dahulu untuk melihat kunci jawaban dan pembahasan."
        action={<Button onClick={() => navigate(`/exam/${session.id}`)}>Lanjutkan Ujian</Button>}
      />
    );
  }

  const counts = {
    all: answers.length,
    wrong: answers.filter((a) => {
      const o = getAnswerOutcome(a);
      return o === 'WRONG' || o === 'PARTIAL';
    }).length,
    empty: answers.filter((a) => getAnswerOutcome(a) === 'EMPTY').length,
    flagged: answers.filter((a) => a.isFlagged).length,
  };

  const renderGridPanel = (closeOnPick = false) => (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-obs-text-muted">
          Filter Review
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { id: 'ALL' as const, label: `Semua (${counts.all})` },
            { id: 'WRONG' as const, label: `Salah / Parsial (${counts.wrong})` },
            { id: 'EMPTY' as const, label: `Kosong (${counts.empty})` },
            { id: 'FLAGGED' as const, label: `Ditandai (${counts.flagged})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-lg border border-transparent px-2.5 py-1.5 text-left text-[11px] font-medium transition-colors ${
                filter === f.id
                  ? 'bg-slate-900 text-white dark:border-obs-border dark:bg-obs-active dark:text-obs-text dark:font-semibold'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover dark:hover:text-obs-text'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {categories.length > 1 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                categoryFilter === 'ALL'
                  ? 'border-[#3B5BDB]/25 bg-[#3B5BDB]/10 text-brand dark:border-[#849DFF]/30 dark:bg-[#3B5BDB]/16 dark:text-brand-tint'
                  : 'border-slate-900/8 bg-light-elevated text-slate-600 dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover'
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
                    : 'border-slate-900/8 bg-light-elevated text-slate-600 dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="-mx-1.5 max-h-72 overflow-y-auto p-1.5 lg:max-h-[360px]">
        {filteredAnswers.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500 dark:text-obs-text-muted">
            Tidak ada nomor pada filter ini.
          </p>
        ) : (
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-5">
            {filteredAnswers.map((ans) => {
              const outcome = getAnswerOutcome(ans);
              const isCurrent = currentAnswer?.id === ans.id;

              let colorClass =
                'border-slate-200 bg-slate-100 text-slate-600 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-muted';
              if (outcome === 'CORRECT') {
                colorClass =
                  'border-emerald-500 bg-emerald-500 text-white font-semibold dark:border-obs-accent dark:bg-obs-accent dark:text-obs-canvas';
              } else if (outcome === 'WRONG') {
                colorClass =
                  'border-rose-500 bg-rose-500 text-white font-semibold dark:border-obs-danger dark:bg-obs-danger dark:text-white';
              } else if (outcome === 'PARTIAL') {
                colorClass =
                  'border-amber-500 bg-amber-400 text-slate-950 font-semibold dark:border-obs-amber dark:bg-obs-amber dark:text-obs-canvas';
              }

              return (
                <button
                  key={ans.id}
                  type="button"
                  onClick={() => {
                    setActiveAnswerId(ans.id);
                    if (closeOnPick) setDrawerOpen(false);
                  }}
                  className={`tabular-nums-mono relative flex h-[38px] items-center justify-center rounded-[10px] border text-xs font-bold transition-all ${colorClass} ${
                    isCurrent
                      ? 'ring-2 ring-brand ring-offset-2 dark:ring-offset-obs-card'
                      : ''
                  }`}
                >
                  {ans.displayOrder}
                  {ans.isFlagged && (
                    <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-slate-900 dark:bg-obs-canvas" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-x-3 gap-y-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500 dark:border-obs-border-subtle dark:text-obs-text-secondary">
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded bg-emerald-500 dark:bg-obs-accent" /> Benar / Maks
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded bg-rose-500 dark:bg-obs-danger" /> Salah
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded bg-amber-400 dark:bg-obs-amber" /> Parsial TKP
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded bg-slate-300 dark:bg-obs-elevated dark:border dark:border-obs-border" /> Kosong
        </span>
      </div>
    </div>
  );

  const stemFontClass =
    fontSize === 'xlarge'
      ? 'text-xl leading-relaxed'
      : fontSize === 'large'
      ? 'text-lg leading-relaxed'
      : 'text-base leading-relaxed';

  const filterLabel =
    filter === 'WRONG'
      ? 'Salah / Parsial'
      : filter === 'EMPTY'
        ? 'Kosong'
        : filter === 'FLAGGED'
          ? 'Ditandai'
          : 'Semua Soal';

  if (isMobile) {
    return (
      <ReviewMobileView
        session={session}
        filteredAnswers={filteredAnswers}
        currentIdx={currentIdx}
        currentAnswer={currentAnswer}
        filterLabel={filterLabel}
        stemFontClass={stemFontClass}
        drawerMounted={drawerPresence.mounted}
        drawerVisible={drawerPresence.visible}
        renderGridPanel={renderGridPanel}
        getAnswerOutcome={getAnswerOutcome}
        onBackToScorecard={() => navigate(`/history/${session.id}`)}
        onResetFilters={() => {
          setFilter('ALL');
          setCategoryFilter('ALL');
        }}
        onPrev={() => {
          if (currentIdx > 0) setActiveAnswerId(filteredAnswers[currentIdx - 1].id);
        }}
        onNext={() => {
          if (currentIdx < filteredAnswers.length - 1) {
            setActiveAnswerId(filteredAnswers[currentIdx + 1].id);
          }
        }}
        onOpenDrawer={() => setDrawerOpen(true)}
        onCloseDrawer={() => setDrawerOpen(false)}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <button
            type="button"
            onClick={() => navigate(`/history/${session.id}`)}
            className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Scorecard
          </button>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-obs-text sm:text-2xl">
            Review Pembahasan
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm dark:text-obs-text-secondary">
            {session.title} · Skor {session.totalScore}/{session.maxPossibleScore}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          className="lg:hidden"
          icon={<LayoutGrid className="h-4 w-4" />}
          onClick={() => setDrawerOpen(true)}
        >
          Daftar Nomor ({filteredAnswers.length})
        </Button>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8">
          {!currentAnswer ? (
            <EmptyState
              icon={<CheckCircle2 className="h-6 w-6 text-emerald-500 dark:text-obs-accent-tint" />}
              title="Tidak ada soal pada filter ini"
              description={
                filter === 'WRONG'
                  ? 'Keren! Tidak ada jawaban salah pada filter kategori ini.'
                  : 'Ubah filter untuk melihat soal lainnya.'
              }
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setFilter('ALL');
                    setCategoryFilter('ALL');
                  }}
                >
                  Tampilkan Semua Soal
                </Button>
              }
            />
          ) : (
            (() => {
              const snap = currentAnswer.questionSnapshot;
              const outcome = getAnswerOutcome(currentAnswer);
              const isWeighted = snap.scoringType === 'WEIGHTED_OPTION';
              const maxWeight = isWeighted
                ? Math.max(...snap.options.map((o) => o.scoreWeight ?? 0), 0)
                : snap.correctScore;

              const optMap = new Map(snap.options.map((o) => [o.label, o]));
              const orderedLabels =
                currentAnswer.optionOrder.length > 0
                  ? currentAnswer.optionOrder
                  : snap.options.map((o) => o.label);

              return (
                <Card className="rounded-[22px]">
                  <CardContent className="p-5 sm:p-7">
                    {/* Card Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-obs-border-subtle">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="tabular-nums-mono text-sm font-bold text-slate-900 dark:text-obs-text">
                          Soal No. {currentAnswer.displayOrder}
                        </span>
                        <Badge variant="primary">{snap.categoryName}</Badge>
                        {snap.topic && <Badge variant="neutral">{snap.topic}</Badge>}
                        {currentAnswer.isFlagged && (
                          <Badge variant="warning">
                            <Flag className="h-3 w-3" /> Sempat Ditandai
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {(currentAnswer.timeSpentSeconds ?? 0) > 0 && (
                          <span
                            title="Waktu yang dihabiskan pada soal ini"
                            className="tabular-nums-mono inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary"
                          >
                            <Timer className="h-3 w-3 text-slate-400 dark:text-obs-accent-tint" />
                            {formatDurationReadable(currentAnswer.timeSpentSeconds)}
                          </span>
                        )}
                        {outcome === 'CORRECT' && (
                          <Badge variant="success">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {isWeighted ? 'Poin Maksimal' : 'Benar'} ({(currentAnswer.scoreEarned ?? 0) >= 0 ? '+' : ''}
                            {currentAnswer.scoreEarned ?? 0})
                          </Badge>
                        )}
                        {outcome === 'WRONG' && (
                          <Badge variant="danger">
                            <XCircle className="h-3.5 w-3.5" /> Salah ({currentAnswer.scoreEarned ?? 0})
                          </Badge>
                        )}
                        {outcome === 'PARTIAL' && (
                          <Badge variant="warning">
                            Poin Parsial (+{currentAnswer.scoreEarned ?? 0}/{maxWeight})
                          </Badge>
                        )}
                        {outcome === 'EMPTY' && (
                          <Badge variant="neutral">
                            <MinusCircle className="h-3.5 w-3.5" /> Tidak Dijawab (0)
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Question Stem & Image */}
                    <RichMathText
                      as="div"
                      text={snap.stem}
                      className={`mt-5 whitespace-pre-line font-medium text-slate-900 dark:text-obs-text ${stemFontClass}`}
                    />

                    {snap.imageUrl && (
                      <QuestionImage src={snap.imageUrl} alt={`Gambar soal nomor ${currentAnswer.displayOrder}`} />
                    )}

                    {/* Options with Correct Answer Highlight */}
                    <div className="mt-6 space-y-2.5">
                      {orderedLabels.map((origLabel, idx) => {
                        const opt = optMap.get(origLabel);
                        if (!opt) return null;
                        const displayLabel = DISPLAY_LABELS[idx] ?? opt.label;
                        const isUserChoice = currentAnswer.selectedOptionLabel === opt.label;
                        const isBestOption = isWeighted
                          ? (opt.scoreWeight ?? 0) === maxWeight && maxWeight > 0
                          : Boolean(opt.isCorrect);

                        let tileStyle =
                          'border-slate-200 bg-white dark:border-obs-border dark:bg-obs-elevated/60';
                        let letterStyle =
                          'border-slate-300 bg-slate-50 text-slate-700 dark:border-obs-border dark:bg-obs-card dark:text-obs-text-secondary';

                        if (isBestOption) {
                          tileStyle =
                            'border-emerald-400 bg-emerald-50/75 dark:border-[#10B981]/45 dark:bg-[#10B981]/10';
                          letterStyle =
                            'border-emerald-600 bg-emerald-600 text-white dark:border-obs-accent dark:bg-obs-accent dark:text-obs-canvas';
                        } else if (isUserChoice && !isWeighted) {
                          tileStyle =
                            'border-rose-400 bg-rose-50/75 dark:border-[#EF4444]/45 dark:bg-[#EF4444]/10';
                          letterStyle =
                            'border-rose-600 bg-rose-600 text-white dark:border-obs-danger dark:bg-obs-danger dark:text-white';
                        } else if (isUserChoice && isWeighted) {
                          tileStyle =
                            'border-amber-400 bg-amber-50/75 dark:border-[#F59E0B]/45 dark:bg-[#F59E0B]/10';
                          letterStyle =
                            'border-amber-500 bg-amber-500 text-slate-950 dark:border-obs-amber dark:bg-obs-amber dark:text-obs-canvas';
                        }

                        return (
                          <div
                            key={opt.label}
                            className={`flex flex-col gap-2 rounded-xl border p-3.5 sm:flex-row sm:items-start sm:justify-between ${tileStyle}`}
                          >
                            <div className="flex items-start gap-3">
                              <span
                                className={`tabular-nums-mono mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${letterStyle}`}
                              >
                                {displayLabel}
                              </span>
                              <div className="min-w-0 space-y-2">
                                {opt.imageUrl && (
                                  <img
                                    src={opt.imageUrl}
                                    alt={`Gambar opsi ${displayLabel}`}
                                    className="block max-h-28 max-w-full rounded-lg border border-slate-200 bg-white object-contain p-1 dark:border-obs-border"
                                  />
                                )}
                                {opt.text && (
                                  <RichMathText
                                    text={opt.text}
                                    className="block text-sm leading-relaxed text-slate-800 dark:text-obs-text"
                                  />
                                )}
                              </div>
                            </div>

                            <div className="flex shrink-0 flex-wrap items-center gap-1.5 pl-10 sm:pl-2">
                              {isWeighted ? (
                                <>
                                  {isUserChoice && <Badge variant="primary">Jawaban Kamu</Badge>}
                                  <Badge variant={isBestOption ? 'success' : 'neutral'}>
                                    {isBestOption && <Star className="h-3 w-3" />}
                                    +{opt.scoreWeight ?? 0} poin
                                  </Badge>
                                </>
                              ) : (
                                <>
                                  {isUserChoice && isBestOption && (
                                    <Badge variant="success">
                                      <CheckCircle2 className="h-3 w-3" /> Jawaban Kamu (Benar)
                                    </Badge>
                                  )}
                                  {isUserChoice && !isBestOption && (
                                    <Badge variant="danger">
                                      <XCircle className="h-3 w-3" /> Jawaban Kamu
                                    </Badge>
                                  )}
                                  {!isUserChoice && isBestOption && (
                                    <Badge variant="success">
                                      <CheckCircle2 className="h-3 w-3" /> Jawaban Benar
                                    </Badge>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Explanation Box */}
                    <div className="mt-6 rounded-xl border border-blue-200/80 bg-blue-50/60 p-4 dark:border-obs-border dark:bg-obs-elevated">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-obs-accent-tint">
                        <Lightbulb className="h-4 w-4" />
                        Pembahasan
                      </div>
                      <RichMathText
                        as="p"
                        text={
                          snap.explanation ||
                          'Belum ada catatan pembahasan tertulis untuk soal ini.'
                        }
                        className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-obs-text-secondary"
                      />
                    </div>

                    {/* Prev / Next Navigation */}
                    <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5 dark:border-obs-border-subtle">
                      <Button
                        variant="secondary"
                        disabled={currentIdx <= 0}
                        icon={<ChevronLeft className="h-4 w-4" />}
                        onClick={() => setActiveAnswerId(filteredAnswers[currentIdx - 1].id)}
                      >
                        Sebelumnya
                      </Button>
                      <span className="tabular-nums-mono text-xs text-slate-400 dark:text-obs-text-muted">
                        {currentIdx + 1} / {filteredAnswers.length}
                      </span>
                      <Button
                        variant="secondary"
                        disabled={currentIdx >= filteredAnswers.length - 1}
                        onClick={() => setActiveAnswerId(filteredAnswers[currentIdx + 1].id)}
                      >
                        Selanjutnya
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })()
          )}
        </div>

        {/* Desktop Sidebar */}
        <aside className="hidden lg:col-span-4 lg:block">
          <Card className="sticky top-20">
            <CardContent className="p-5">{renderGridPanel(false)}</CardContent>
          </Card>
        </aside>
      </div>

      {/* Mobile Drawer (Two-Way Slide Animation) */}
      {drawerPresence.mounted && (
        <div className="fixed inset-0 z-40 flex items-end lg:hidden">
          <div
            className={`sheet-backdrop-transition fixed inset-0 bg-slate-950/50 backdrop-blur-xs dark:bg-black/65 ${
              drawerPresence.visible ? 'opacity-100' : 'opacity-0'
            }`}
            onClick={() => setDrawerOpen(false)}
          />
          <div
            className={`sheet-panel-transition obs-overlay-shadow relative z-10 max-h-[82vh] w-full overflow-y-auto rounded-t-[24px] border-t border-slate-200 bg-white px-5 pb-5 pt-3 shadow-2xl dark:border-obs-border dark:bg-obs-card ${
              drawerPresence.visible ? 'translate-y-0' : 'translate-y-full'
            }`}
          >
            <div className="mb-2.5 flex justify-center">
              <div className="h-1 w-10 rounded-full bg-slate-300 dark:bg-white/20" />
            </div>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900 dark:text-obs-text">
                Navigasi Review Soal
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-obs-text-secondary dark:hover:bg-obs-elevated"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderGridPanel(true)}
          </div>
        </div>
      )}
    </div>
  );
}
