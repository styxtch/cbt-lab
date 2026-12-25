import { useEffect, useMemo, useState } from 'react';

export type MiniOptionKey = 'A' | 'B' | 'C' | 'D';

const OPTION_KEYS: readonly MiniOptionKey[] = ['A', 'B', 'C', 'D'];
const LAST_Q_STORAGE_KEY = 'cbt_lab_hero_last_q';

interface RawMiniExamQuestion {
  id: string;
  categoryLabel: string;
  questionNumber: number;
  totalQuestions: number;
  stem: string;
  options: { label: string; isCorrect: boolean }[];
  explanationDesktop: [string, string];
  explanationMobile: string;
}

export interface ShuffledMiniOption {
  key: MiniOptionKey;
  label: string;
  isCorrect: boolean;
}

export interface PreparedMiniExamQuestion {
  id: string;
  categoryLabel: string;
  questionNumber: number;
  totalQuestions: number;
  stem: string;
  options: ShuffledMiniOption[];
  correctKey: MiniOptionKey;
  correctLabel: string;
  explanationDesktop: [string, string];
  explanationMobile: string;
}

const MINI_EXAM_POOL: readonly RawMiniExamQuestion[] = [
  {
    id: 'tiu-numerik-1',
    categoryLabel: 'TIU • Numerik',
    questionNumber: 32,
    totalQuestions: 110,
    stem: 'Jika $3x + 2y = 24$ dan $x - y = 3$, berapakah nilai dari $x^2 - y^2$?',
    options: [
      { label: '21', isCorrect: false },
      { label: '27', isCorrect: true },
      { label: '33', isCorrect: false },
      { label: '39', isCorrect: false },
    ],
    explanationDesktop: [
      'Dari $x - y = 3$, diperoleh $x = y + 3$. Substitusikan ke $3(y + 3) + 2y = 24 \\Rightarrow 5y = 15 \\Rightarrow y = 3$ dan $x = 6$.',
      'Maka $x^2 - y^2 = 6^2 - 3^2 = 36 - 9 = 27$.',
    ],
    explanationMobile:
      '$x = y + 3 \\Rightarrow 3(y + 3) + 2y = 24 \\Rightarrow y = 3, x = 6$. Jadi $x^2 - y^2 = 36 - 9 = 27$.',
  },
  {
    id: 'tiu-deret-2',
    categoryLabel: 'TIU • Deret',
    questionNumber: 18,
    totalQuestions: 110,
    stem: 'Tentukan bilangan berikutnya dari pola deret: $3,\\; 7,\\; 15,\\; 31,\\; 63,\\; \\dots$',
    options: [
      { label: '95', isCorrect: false },
      { label: '125', isCorrect: false },
      { label: '127', isCorrect: true },
      { label: '129', isCorrect: false },
    ],
    explanationDesktop: [
      'Selisih antar suku berlipat dua: $+4, +8, +16, +32$, sehingga selisih berikutnya adalah $+64$.',
      'Atau gunakan rumus pola $2n + 1$: $2(63) + 1 = 127$.',
    ],
    explanationMobile:
      'Pola $2n + 1$ (selisih $+4, +8, +16, +32, +64$): $63 + 64 = 127$.',
  },
  {
    id: 'utbk-pm-3',
    categoryLabel: 'UTBK • Penalaran Mat',
    questionNumber: 14,
    totalQuestions: 20,
    stem: 'Pipa A mengisi penuh tangki dalam $6$ jam dan pipa B dalam $4$ jam. Jika dibuka bersamaan, tangki penuh dalam...',
    options: [
      { label: '2 jam 15 menit', isCorrect: false },
      { label: '2 jam 24 menit', isCorrect: true },
      { label: '2 jam 30 menit', isCorrect: false },
      { label: '3 jam 00 menit', isCorrect: false },
    ],
    explanationDesktop: [
      'Debit gabungan: $\\frac{1}{t} = \\frac{1}{6} + \\frac{1}{4} = \\frac{5}{12}$, sehingga $t = \\frac{12}{5} = 2{,}4$ jam.',
      'Konversi $0{,}4 \\times 60 = 24$ menit, jadi total waktu adalah $2$ jam $24$ menit.',
    ],
    explanationMobile:
      '$\\frac{1}{t} = \\frac{1}{6} + \\frac{1}{4} = \\frac{5}{12} \\Rightarrow t = 2{,}4$ jam $= 2$ jam $24$ menit.',
  },
  {
    id: 'tiu-silogisme-4',
    categoryLabel: 'TIU • Silogisme',
    questionNumber: 45,
    totalQuestions: 110,
    stem: 'Semua peserta yang lolos SKD mengikuti tes SKB. Sebagian peserta dari Kota X lolos SKD. Simpulan yang tepat adalah...',
    options: [
      { label: 'Semua peserta Kota X ikut SKB', isCorrect: false },
      { label: 'Sebagian peserta Kota X ikut SKB', isCorrect: true },
      { label: 'Tidak ada peserta Kota X ikut SKB', isCorrect: false },
      { label: 'Semua peserta SKB dari Kota X', isCorrect: false },
    ],
    explanationDesktop: [
      'Premis 1: Lolos SKD $\\Rightarrow$ ikut SKB. Premis 2: Sebagian peserta Kota X lolos SKD.',
      'Dengan silogisme valid, sebagian peserta Kota X pasti mengikuti tes SKB.',
    ],
    explanationMobile:
      'Sebagian peserta Kota X lolos SKD dan semua yang lolos SKD ikut SKB, jadi sebagian peserta Kota X ikut SKB.',
  },
  {
    id: 'iq-persen-5',
    categoryLabel: 'Tes IQ • Numerik',
    questionNumber: 9,
    totalQuestions: 40,
    stem: 'Harga buku didiskon $20\\%$ lalu didiskon lagi $25\\%$ dari harga setelah diskon pertama. Total diskon efektifnya adalah...',
    options: [
      { label: '35%', isCorrect: false },
      { label: '40%', isCorrect: true },
      { label: '45%', isCorrect: false },
      { label: '50%', isCorrect: false },
    ],
    explanationDesktop: [
      'Misalkan harga awal $100$. Setelah diskon $20\\%$, harga menjadi $80$.',
      'Diskon kedua $25\\% \\times 80 = 20$, harga akhir $60$. Total diskon $= 100 - 60 = 40\\%$.',
    ],
    explanationMobile:
      'Harga $100 \\xrightarrow{-20\\%} 80 \\xrightarrow{-25\\%} 60$, sehingga total diskon efektif $= 40\\%$.',
  },
];

function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function prepareQuestion(raw: RawMiniExamQuestion): PreparedMiniExamQuestion {
  const shuffled = shuffleArray(raw.options);
  const options: ShuffledMiniOption[] = shuffled.map((opt, idx) => ({
    key: OPTION_KEYS[idx],
    label: opt.label,
    isCorrect: opt.isCorrect,
  }));
  const correct = options.find((o) => o.isCorrect) ?? options[0];

  return {
    id: raw.id,
    categoryLabel: raw.categoryLabel,
    questionNumber: raw.questionNumber,
    totalQuestions: raw.totalQuestions,
    stem: raw.stem,
    options,
    correctKey: correct.key,
    correctLabel: correct.label,
    explanationDesktop: raw.explanationDesktop,
    explanationMobile: raw.explanationMobile,
  };
}

function readLastQuestionId(): string | null {
  try {
    return window.sessionStorage.getItem(LAST_Q_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeLastQuestionId(id: string): void {
  try {
    window.sessionStorage.setItem(LAST_Q_STORAGE_KEY, id);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function pickRandomMiniExamQuestion(excludeId?: string | null): PreparedMiniExamQuestion {
  const lastId = excludeId !== undefined ? excludeId : readLastQuestionId();
  const candidates = MINI_EXAM_POOL.filter((q) => q.id !== lastId);
  const pool = candidates.length > 0 ? candidates : MINI_EXAM_POOL;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  writeLastQuestionId(chosen.id);
  return prepareQuestion(chosen);
}

/**
 * Splits a text containing inline LaTeX ($...$) into atomic tokens so typewriter
 * animation reveals plain characters smoothly while keeping each LaTeX formula intact.
 */
function tokenizeMathText(text: string): string[] {
  const parts = text.split(/(\$[^$]+\$)/g);
  const tokens: string[] = [];
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('$') && part.endsWith('$')) {
      tokens.push(part);
    } else {
      for (const ch of Array.from(part)) {
        tokens.push(ch);
      }
    }
  }
  return tokens;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useMiniExamReveal(stem: string, runKey: number) {
  const tokens = useMemo(() => tokenizeMathText(stem), [stem]);
  const [typedCount, setTypedCount] = useState<number>(() =>
    prefersReducedMotion() ? tokens.length : 0
  );
  const [visibleOptions, setVisibleOptions] = useState<number>(() =>
    prefersReducedMotion() ? 4 : 0
  );

  // Reset & start typewriter whenever question changes
  useEffect(() => {
    if (prefersReducedMotion()) {
      setTypedCount(tokens.length);
      setVisibleOptions(4);
      return;
    }

    setTypedCount(0);
    setVisibleOptions(0);

    let current = 0;
    const typeInterval = window.setInterval(() => {
      current += 1;
      setTypedCount(current);
      if (current >= tokens.length) {
        window.clearInterval(typeInterval);
      }
    }, 18);

    return () => window.clearInterval(typeInterval);
  }, [tokens, runKey]);

  const isTypingDone = typedCount >= tokens.length;

  // After typing finishes, reveal options A -> B -> C -> D one by one
  useEffect(() => {
    if (!isTypingDone || prefersReducedMotion()) return;
    if (visibleOptions >= 4) return;

    const timer = window.setTimeout(
      () => {
        setVisibleOptions((prev) => Math.min(4, prev + 1));
      },
      visibleOptions === 0 ? 120 : 115
    );

    return () => window.clearTimeout(timer);
  }, [isTypingDone, visibleOptions]);

  const typedText = useMemo(() => tokens.slice(0, typedCount).join(''), [tokens, typedCount]);

  return {
    typedText,
    isTypingDone,
    visibleOptions,
    allRevealed: isTypingDone && visibleOptions >= 4,
  };
}
