import { useState } from 'react';
import {
  Brain,
  Check,
  GraduationCap,
  ShieldCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { Reveal } from './Reveal';

type SkdSimPresetKey = 'umum' | 'cumlaude' | 'disabilitas' | 'olahragawan';
type DomainCardKey = 'cpns' | 'utbk' | 'iq';

interface SkdSimPreset {
  id: SkdSimPresetKey;
  label: string;
  ruleSummary: string;
  twkMin: number | null;
  tiuMin: number | null;
  tkpMin: number | null;
  totalMin: number | null;
}

const SKD_SIM_PRESETS: SkdSimPreset[] = [
  {
    id: 'umum',
    label: 'Umum',
    ruleSummary: 'TWK ≥ 65 · TIU ≥ 80 · TKP ≥ 166',
    twkMin: 65,
    tiuMin: 80,
    tkpMin: 166,
    totalMin: null,
  },
  {
    id: 'cumlaude',
    label: 'Cum Laude & Diaspora',
    ruleSummary: 'TIU ≥ 85 · Kumulatif ≥ 311',
    twkMin: null,
    tiuMin: 85,
    tkpMin: null,
    totalMin: 311,
  },
  {
    id: 'disabilitas',
    label: 'Disabilitas & Papua',
    ruleSummary: 'TIU ≥ 60 · Kumulatif ≥ 286',
    twkMin: null,
    tiuMin: 60,
    tkpMin: null,
    totalMin: 286,
  },
  {
    id: 'olahragawan',
    label: 'Olahragawan',
    ruleSummary: 'Tanpa batas angka tetap (nilai terendah jalur)',
    twkMin: null,
    tiuMin: null,
    tkpMin: null,
    totalMin: null,
  },
];

const DOMAIN_ITEMS: {
  id: DomainCardKey;
  shortTitle: string;
  subtitle: string;
  fullTitle: string;
  badge: string;
  description: string;
  icon: typeof ShieldCheck;
  fanClass: string;
  surfaceClass: string;
  iconClass: string;
}[] = [
  {
    id: 'cpns',
    shortTitle: 'CPNS SKD & SKB',
    subtitle: 'TWK, TIU, TKP + Gaya CAT BKN',
    fullTitle: 'CPNS SKD & SKB 2026',
    badge: '110 Soal · 100 Menit',
    description:
      'TWK, TIU (+5/0), dan TKP (bobot opsi 1–5) lengkap dengan 5 preset jalur formasi KepmenPANRB 674/2026, tampilan gaya CAT BKN, serta simulasi afirmasi SKB +10%.',
    icon: ShieldCheck,
    fanClass: 'sm:-rotate-[3deg] sm:translate-y-1',
    surfaceClass:
      'bg-gradient-to-br from-[#DBEAFE] to-[#EFF6FF] text-slate-900 dark:from-[#1B2A4A] dark:to-[#151F35] dark:text-obs-text',
    iconClass: 'bg-white/90 text-brand dark:bg-obs-card/90 dark:text-brand-tint',
  },
  {
    id: 'utbk',
    shortTitle: 'UTBK-SNBT',
    subtitle: '7 Subtes TPS & Literasi',
    fullTitle: 'UTBK-SNBT 7 Subtes',
    badge: 'Skala 200–1000',
    description:
      'Mencakup Penalaran Umum, PPU, PBM, Pengetahuan Kuantitatif, Literasi Bahasa Indonesia & Inggris, serta Penalaran Matematika dengan rumus LaTeX offline.',
    icon: GraduationCap,
    fanClass: 'sm:rotate-0 sm:-translate-y-1',
    surfaceClass:
      'bg-gradient-to-br from-[#EDE9FE] to-[#F5F3FF] text-slate-900 dark:from-[#2B204A] dark:to-[#1C1830] dark:text-obs-text',
    iconClass: 'bg-white/90 text-violet-600 dark:bg-obs-card/90 dark:text-violet-300',
  },
  {
    id: 'iq',
    shortTitle: 'Tes IQ Figural',
    subtitle: 'Verbal, Numerik & Pola Gambar',
    fullTitle: 'Tes IQ & Figural Spasial',
    badge: 'Gambar Opsi A–E',
    description:
      'Latihan analogi verbal, deret numerik, matriks 3×3, hingga rotasi figural—mendukung gambar langsung pada stem soal maupun tiap pilihan jawaban A–E.',
    icon: Brain,
    fanClass: 'sm:rotate-[3deg] sm:translate-y-1.5',
    surfaceClass:
      'bg-gradient-to-br from-[#FEF3C7] to-[#FFFBEB] text-slate-900 dark:from-[#3A2C16] dark:to-[#241E15] dark:text-obs-text',
    iconClass: 'bg-white/90 text-amber-600 dark:bg-obs-card/90 dark:text-amber-300',
  },
];

const TWK_TOTAL_QUESTIONS = 30;
const TIU_TOTAL_QUESTIONS = 35;
const TKP_TOTAL_QUESTIONS = 45;
const POINTS_PER_BINARY_QUESTION = 5;

function formatIndonesianDecimal(value: number) {
  return value.toFixed(2).replace('.', ',');
}

function renderBinaryQuestionHint(score: number, totalQuestions: number, minScore: number | null) {
  const correctCount = Math.round(score / POINTS_PER_BINARY_QUESTION);
  const minQuestions =
    minScore === null ? null : Math.ceil(minScore / POINTS_PER_BINARY_QUESTION);
  const neededQuestions =
    minScore !== null && score < minScore
      ? Math.ceil((minScore - score) / POINTS_PER_BINARY_QUESTION)
      : 0;

  return (
    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px]">
      <span className="tabular-nums-mono text-slate-500 dark:text-obs-text-muted">
        {correctCount}/{totalQuestions} soal benar
      </span>
      {minQuestions === null ? (
        <span className="text-slate-400 dark:text-obs-text-muted">Tanpa PG subtes</span>
      ) : neededQuestions > 0 ? (
        <span className="tabular-nums-mono font-semibold text-rose-600 dark:text-rose-400">
          min. {minQuestions} soal · butuh +{neededQuestions} soal lagi
        </span>
      ) : (
        <span className="tabular-nums-mono text-slate-500 dark:text-obs-text-muted">
          min. {minQuestions} soal untuk lolos PG
        </span>
      )}
    </div>
  );
}

function renderTkpQuestionHint(score: number, minScore: number | null) {
  const avgScore = formatIndonesianDecimal(score / TKP_TOTAL_QUESTIONS);
  const minAvg = minScore === null ? null : formatIndonesianDecimal(minScore / TKP_TOTAL_QUESTIONS);
  const neededPoints = minScore !== null && score < minScore ? minScore - score : 0;

  return (
    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px]">
      <span className="tabular-nums-mono text-slate-500 dark:text-obs-text-muted">
        {TKP_TOTAL_QUESTIONS} soal · rata-rata {avgScore}/5
      </span>
      {minAvg === null ? (
        <span className="text-slate-400 dark:text-obs-text-muted">Tanpa PG subtes</span>
      ) : neededPoints > 0 ? (
        <span className="tabular-nums-mono font-semibold text-rose-600 dark:text-rose-400">
          min. rata-rata {minAvg} · kurang +{neededPoints} poin
        </span>
      ) : (
        <span className="tabular-nums-mono text-slate-500 dark:text-obs-text-muted">
          min. rata-rata {minAvg}/soal untuk lolos PG
        </span>
      )}
    </div>
  );
}

function renderSubtestStatus(score: number, min: number | null) {
  if (min === null) {
    return (
      <span className="rounded-full bg-brand/12 px-2 py-0.5 text-[11px] font-bold text-brand dark:bg-brand/20 dark:text-brand-tint">
        Bebas PG
      </span>
    );
  }
  if (score >= min) {
    return (
      <span className="rounded-full bg-emerald-500/14 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-obs-accent-tint">
        Aman
      </span>
    );
  }
  return (
    <span className="rounded-full bg-rose-500/14 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-400">
      Kurang
    </span>
  );
}

export function LandingInteractiveBento() {
  const [presetId, setPresetId] = useState<SkdSimPresetKey>('umum');
  const [twk, setTwk] = useState(95);
  const [tiu, setTiu] = useState(120);
  const [tkp, setTkp] = useState(190);

  const [isOfflineSim, setIsOfflineSim] = useState(false);
  const [activeSimQ, setActiveSimQ] = useState(42);
  const [lastSavedQ, setLastSavedQ] = useState<number | null>(null);

  const [selectedDomain, setSelectedDomain] = useState<DomainCardKey>('cpns');

  const preset = SKD_SIM_PRESETS.find((p) => p.id === presetId) ?? SKD_SIM_PRESETS[0];
  const totalScore = twk + tiu + tkp;
  const cumulativeShortfall =
    preset.totalMin !== null ? Math.max(0, preset.totalMin - totalScore) : 0;
  const cumulativeSurplus =
    preset.totalMin !== null ? Math.max(0, totalScore - preset.totalMin) : 0;
  const cumulativeEqBinaryQuestions = Math.ceil(
    cumulativeShortfall / POINTS_PER_BINARY_QUESTION
  );
  const passed =
    (preset.twkMin === null || twk >= preset.twkMin) &&
    (preset.tiuMin === null || tiu >= preset.tiuMin) &&
    (preset.tkpMin === null || tkp >= preset.tkpMin) &&
    (preset.totalMin === null || totalScore >= preset.totalMin);

  const activeDomainMeta =
    DOMAIN_ITEMS.find((item) => item.id === selectedDomain) ?? DOMAIN_ITEMS[0];

  const handleSaveSimAnswer = () => {
    const saved = activeSimQ;
    setLastSavedQ(saved);
    setActiveSimQ((prev) => (prev < 110 ? prev + 1 : 42));
  };

  return (
    <section id="fitur" className="py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mx-auto max-w-3xl text-center">
          <div className="text-xs font-bold tracking-widest text-brand uppercase dark:text-brand-tint">
            Dirancang untuk Latihan Serius
          </div>
          <h2 className="mt-2 text-2xl font-extrabold leading-[1.12] tracking-tight text-slate-900 dark:text-obs-text sm:text-4xl">
            Tahu siap atau belum,{' '}
            <span className="font-editorial text-[1.06em] text-brand dark:text-brand-tint">
              sebelum hari ujian.
            </span>
          </h2>
        </Reveal>

        {/* ROW 1: Interactive Bento Pair (Passing Grade Simulator + Offline PWA Simulator) */}
        <div className="mt-8 grid gap-5 lg:grid-cols-12">
          {/* Card A: Interactive CPNS SKD Passing Grade Simulator */}
          <Reveal delay={60} className="lg:col-span-7">
            <div className="landing-elevated-card h-full rounded-[26px] border border-brand/15 bg-gradient-to-br from-[#EAF2FF] via-[#F1F6FF] to-white p-5 dark:border-brand-tint/18 dark:from-[#3B5BDB]/20 dark:via-[#131726] dark:to-[#121520] sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-obs-text sm:text-xl">
                    Cek lolos passing grade seketika.
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-obs-text-secondary sm:text-sm">
                    Geser skor TWK, TIU, dan TKP atau ganti jalur formasi KepmenPANRB 674/2026.
                  </p>
                </div>

                <div
                  className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold text-white shadow-md transition-all duration-200 ${
                    passed
                      ? '-rotate-[2deg] bg-emerald-600 dark:bg-obs-accent'
                      : 'rotate-[1.5deg] bg-rose-600 dark:bg-obs-danger'
                  }`}
                >
                  {passed ? '✓ Lulus Passing Grade' : '✗ Belum Memenuhi PG'}
                </div>
              </div>

              {/* Formation Preset Chips */}
              <div className="mt-4 flex flex-wrap gap-1.5">
                {SKD_SIM_PRESETS.map((item) => {
                  const active = item.id === presetId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPresetId(item.id)}
                      className={`rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                        active
                          ? 'border-brand bg-brand text-white shadow-xs'
                          : 'border-slate-900/10 bg-white/90 text-slate-700 hover:bg-white dark:border-white/10 dark:bg-obs-card/85 dark:text-obs-text-secondary dark:hover:text-obs-text'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {/* Inner Live Score Widget */}
              <div className="mt-5 rounded-2xl border border-slate-900/8 bg-white/95 p-4 shadow-xs dark:border-white/10 dark:bg-obs-card/95 sm:p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-900/8 pb-3.5 dark:border-white/8">
                  <div>
                    <div className="text-xs font-semibold text-slate-500 dark:text-obs-text-muted">
                      Total Skor SKD
                    </div>
                    <div className="mt-0.5 flex items-baseline gap-1.5">
                      <span className="tabular-nums-mono text-3xl font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
                        {totalScore}
                      </span>
                      <span className="tabular-nums-mono text-xs text-slate-400 dark:text-obs-text-muted">
                        / 550
                      </span>
                    </div>
                  </div>
                  <div className="text-left sm:text-right">
                    <div className="text-xs text-slate-500 dark:text-obs-text-muted">
                      Target Minimum Jalur
                    </div>
                    <div className="tabular-nums-mono mt-0.5 text-xs font-bold text-brand dark:text-brand-tint">
                      {preset.ruleSummary}
                    </div>
                  </div>
                </div>

                {/* Cumulative Passing Grade Summary (Cum Laude & Disabilitas) */}
                {preset.totalMin !== null &&
                  (cumulativeShortfall > 0 ? (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-rose-500/20 bg-rose-500/8 px-3 py-2 text-[11px] text-rose-700 dark:border-rose-400/20 dark:bg-rose-500/12 dark:text-rose-300">
                      <span className="tabular-nums-mono font-bold">
                        Kurang {cumulativeShortfall} poin dari kumulatif ({preset.totalMin})
                      </span>
                      <span className="tabular-nums-mono font-medium">
                        ≈ +{cumulativeEqBinaryQuestions} soal TWK/TIU atau +{cumulativeShortfall}{' '}
                        poin TKP
                      </span>
                    </div>
                  ) : (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-emerald-500/20 bg-emerald-500/8 px-3 py-2 text-[11px] text-emerald-700 dark:border-obs-accent-tint/20 dark:bg-obs-accent/12 dark:text-obs-accent-tint">
                      <span className="tabular-nums-mono font-bold">
                        Target kumulatif terpenuhi ({totalScore} / {preset.totalMin})
                      </span>
                      <span className="tabular-nums-mono font-medium">
                        {cumulativeSurplus > 0
                          ? `+${cumulativeSurplus} poin di atas batas`
                          : 'Pas di ambang batas'}
                      </span>
                    </div>
                  ))}

                {/* 3 Interactive Sliders */}
                <div className="mt-4 space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="flex items-center gap-2 text-slate-800 dark:text-obs-text">
                        <span>TWK</span>
                        {renderSubtestStatus(twk, preset.twkMin)}
                      </span>
                      <span className="tabular-nums-mono font-bold text-slate-900 dark:text-obs-text">
                        {twk}{' '}
                        <span className="font-medium text-slate-400 dark:text-obs-text-muted">
                          / 150 (PG {preset.twkMin ?? '–'})
                        </span>
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Simulasi skor TWK"
                      min={0}
                      max={150}
                      step={5}
                      value={twk}
                      onChange={(e) => setTwk(Number(e.target.value))}
                      className="cbt-range-slider mt-2 w-full bg-brand/20 dark:bg-brand-tint/22"
                    />
                    {renderBinaryQuestionHint(twk, TWK_TOTAL_QUESTIONS, preset.twkMin)}
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="flex items-center gap-2 text-slate-800 dark:text-obs-text">
                        <span>TIU</span>
                        {renderSubtestStatus(tiu, preset.tiuMin)}
                      </span>
                      <span className="tabular-nums-mono font-bold text-slate-900 dark:text-obs-text">
                        {tiu}{' '}
                        <span className="font-medium text-slate-400 dark:text-obs-text-muted">
                          / 175 (PG {preset.tiuMin ?? '–'})
                        </span>
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Simulasi skor TIU"
                      min={0}
                      max={175}
                      step={5}
                      value={tiu}
                      onChange={(e) => setTiu(Number(e.target.value))}
                      className="cbt-range-slider mt-2 w-full bg-brand/20 dark:bg-brand-tint/22"
                    />
                    {renderBinaryQuestionHint(tiu, TIU_TOTAL_QUESTIONS, preset.tiuMin)}
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="flex items-center gap-2 text-slate-800 dark:text-obs-text">
                        <span>TKP</span>
                        {renderSubtestStatus(tkp, preset.tkpMin)}
                      </span>
                      <span className="tabular-nums-mono font-bold text-slate-900 dark:text-obs-text">
                        {tkp}{' '}
                        <span className="font-medium text-slate-400 dark:text-obs-text-muted">
                          / 225 (PG {preset.tkpMin ?? '–'})
                        </span>
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Simulasi skor TKP"
                      min={45}
                      max={225}
                      step={1}
                      value={tkp}
                      onChange={(e) => setTkp(Number(e.target.value))}
                      className="cbt-range-slider mt-2 w-full bg-brand/20 dark:bg-brand-tint/22"
                    />
                    {renderTkpQuestionHint(tkp, preset.tkpMin)}
                  </div>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Card B: Interactive Offline PWA & Auto-Save Simulator */}
          <Reveal delay={140} className="lg:col-span-5">
            <div className="landing-elevated-card-emerald flex h-full flex-col justify-between rounded-[26px] border border-emerald-500/18 bg-gradient-to-br from-[#E7F9F1] via-[#F2FCF7] to-white p-5 dark:border-obs-accent-tint/18 dark:from-[#10B981]/16 dark:via-[#111A1B] dark:to-[#12161E] sm:p-7">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-obs-accent-tint">
                    Offline-First PWA
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsOfflineSim((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-900/10 bg-white px-3 py-1 text-xs font-bold text-slate-800 shadow-2xs transition-transform active:scale-95 dark:border-white/10 dark:bg-obs-card dark:text-obs-text"
                  >
                    {isOfflineSim ? (
                      <WifiOff className="h-3.5 w-3.5 text-amber-500" />
                    ) : (
                      <Wifi className="h-3.5 w-3.5 text-emerald-500" />
                    )}
                    <span>{isOfflineSim ? 'Sambungkan Sinyal' : 'Putuskan Sinyal'}</span>
                  </button>
                </div>

                <h3 className="mt-4 text-lg font-extrabold tracking-tight text-slate-900 dark:text-obs-text sm:text-xl">
                  Sinyal putus? Ujian tetap jalan.
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary sm:text-sm">
                  Coba klik tombol di atas untuk mensimulasikan koneksi mati di tengah tryout.
                </p>
              </div>

              <div className="mt-5 rounded-2xl border border-slate-900/8 bg-white/95 p-4 shadow-xs dark:border-white/10 dark:bg-obs-card/95">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-900 dark:text-obs-text">
                    Sesi SKD CPNS #04
                  </span>
                  <span
                    className={`tabular-nums-mono rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      isOfflineSim
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'bg-emerald-500/15 text-emerald-700 dark:text-obs-accent-tint'
                    }`}
                  >
                    {isOfflineSim ? '● Tanpa Internet (Offline)' : '● Internet Aktif'}
                  </span>
                </div>

                <div className="mt-3 space-y-2 rounded-xl border border-slate-900/8 bg-light-elevated/80 p-3 text-xs dark:border-white/8 dark:bg-obs-elevated/80">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-obs-text-secondary">Soal aktif</span>
                    <span className="tabular-nums-mono font-bold text-slate-900 dark:text-obs-text">
                      No. {activeSimQ} / 110
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-obs-text-secondary">Sisa waktu</span>
                    <span className="tabular-nums-mono font-bold text-brand dark:text-brand-tint">
                      01:12:48
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 dark:text-obs-text-secondary">Penyimpanan</span>
                    <span className="inline-flex items-center gap-1 text-right font-semibold text-emerald-700 dark:text-obs-accent-tint">
                      <Check className="h-3.5 w-3.5 shrink-0" />
                      {lastSavedQ === null
                        ? 'Tersimpan di IndexedDB'
                        : isOfflineSim
                          ? `Soal #${lastSavedQ} tetap tersimpan di IndexedDB`
                          : `Soal #${lastSavedQ} tersimpan di IndexedDB`}
                    </span>
                  </div>
                </div>

                {isOfflineSim && (
                  <div className="mt-3 rounded-xl border border-amber-500/35 bg-amber-500/12 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
                    Mode Offline Aktif — Jawaban &amp; timer tetap berjalan normal dari cache lokal
                    tanpa kehilangan progres.
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleSaveSimAnswer}
                  className="mt-3.5 w-full rounded-xl bg-brand px-3.5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-brand-hover"
                >
                  Simpan Jawaban Soal #{activeSimQ}
                </button>
              </div>
            </div>
          </Reveal>
        </div>

        {/* ROW 2: Fanned Multi-Domain Cards */}
        <Reveal delay={120}>
          <div className="mt-24 grid items-center gap-8 sm:mt-32 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="text-xs font-bold tracking-widest text-brand uppercase dark:text-brand-tint">
                Multi-Domain Ujian
              </div>
              <h3 className="mt-2 text-2xl font-extrabold leading-[1.12] tracking-tight text-slate-900 dark:text-obs-text sm:text-3xl">
                Coba latihan dulu.{' '}
                <span className="font-editorial text-[1.06em] text-brand dark:text-brand-tint">
                  Tanpa daftar.
                </span>
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-obs-text-secondary">
                Pilih kartu domain di samping untuk melihat cakupan subtes dan format penilaiannya.
              </p>

              <div className="surface-card mt-5 rounded-2xl border border-slate-900/8 bg-white p-4 dark:border-white/8 dark:bg-obs-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-slate-900 dark:text-obs-text">
                    {activeDomainMeta.fullTitle}
                  </span>
                  <span className="tabular-nums-mono rounded-full bg-brand/12 px-2.5 py-0.5 text-xs font-bold text-brand dark:bg-brand/20 dark:text-brand-tint">
                    {activeDomainMeta.badge}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary">
                  {activeDomainMeta.description}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7">
              {DOMAIN_ITEMS.map((item) => {
                const Icon = item.icon;
                const isSelected = item.id === selectedDomain;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedDomain(item.id)}
                    className={`group rounded-[24px] p-5 text-left shadow-lg transition-all duration-300 ease-out hover:z-20 hover:-translate-y-2 hover:rotate-0 hover:scale-[1.02] ${
                      item.surfaceClass
                    } ${
                      isSelected
                        ? 'z-10 -translate-y-1.5 rotate-0 scale-[1.02] ring-2 ring-brand dark:ring-brand-tint'
                        : item.fanClass
                    }`}
                  >
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl shadow-xs ${item.iconClass}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="mt-8 text-base font-extrabold tracking-tight">
                      {item.shortTitle}
                    </div>
                    <div className="mt-1 text-xs opacity-75">{item.subtitle}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
