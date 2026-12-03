import { describe, expect, it } from 'vitest';
import { detectExamDomain } from '../../constants/examCatalog';
import type { SessionAnswer } from '../../db/types';
import {
  computeIqEstimate,
  computeTimingAnalytics,
  computeTopicAnalytics,
  computeUtbkScaledScore,
  evaluateSession,
  gradeSingleAnswer,
} from '../scoringEngine';

function makeAnswer(overrides: Partial<SessionAnswer> & { questionSnapshot: SessionAnswer['questionSnapshot'] }): SessionAnswer {
  return {
    id: crypto.randomUUID(),
    sessionId: 'sess-1',
    questionId: 'q-1',
    categoryId: 'cat-1',
    displayOrder: 1,
    optionOrder: ['A', 'B', 'C', 'D', 'E'],
    selectedOptionLabel: null,
    isFlagged: false,
    isCorrect: null,
    scoreEarned: null,
    timeSpentSeconds: 0,
    answeredAt: null,
    ...overrides,
  };
}

describe('scoringEngine', () => {
  it('grades STANDARD questions with positive, zero, negative wrongScore, and empty answers', () => {
    const baseSnapshot = {
      categoryCode: 'SAINTEK-FIS',
      categoryName: 'Saintek · Fisika',
      stem: 'F = m * a',
      scoringType: 'STANDARD' as const,
      correctScore: 4,
      wrongScore: -1,
      emptyScore: 0,
      options: [
        { label: 'A', text: '10 N', isCorrect: false },
        { label: 'B', text: '12 N', isCorrect: true },
      ],
    };

    expect(
      gradeSingleAnswer(makeAnswer({ questionSnapshot: baseSnapshot, selectedOptionLabel: 'B' }))
    ).toEqual({ isCorrect: true, scoreEarned: 4, maxQuestionScore: 4 });

    expect(
      gradeSingleAnswer(makeAnswer({ questionSnapshot: baseSnapshot, selectedOptionLabel: 'A' }))
    ).toEqual({ isCorrect: false, scoreEarned: -1, maxQuestionScore: 4 });

    expect(
      gradeSingleAnswer(makeAnswer({ questionSnapshot: baseSnapshot, selectedOptionLabel: null }))
    ).toEqual({ isCorrect: null, scoreEarned: 0, maxQuestionScore: 4 });
  });

  it('grades WEIGHTED_OPTION (TKP 1-5) accurately for max, partial, and empty choices', () => {
    const tkpSnapshot = {
      categoryCode: 'TKP',
      categoryName: 'Tes Karakteristik Pribadi',
      stem: 'Sikap pelayanan publik...',
      scoringType: 'WEIGHTED_OPTION' as const,
      correctScore: 5,
      wrongScore: 0,
      emptyScore: 0,
      options: [
        { label: 'A', text: 'Opsi 1', scoreWeight: 1 },
        { label: 'B', text: 'Opsi 2', scoreWeight: 2 },
        { label: 'C', text: 'Opsi 3', scoreWeight: 3 },
        { label: 'D', text: 'Opsi 4', scoreWeight: 4 },
        { label: 'E', text: 'Opsi 5', scoreWeight: 5 },
      ],
    };

    expect(
      gradeSingleAnswer(makeAnswer({ questionSnapshot: tkpSnapshot, selectedOptionLabel: 'E' }))
    ).toEqual({ isCorrect: true, scoreEarned: 5, maxQuestionScore: 5 });

    expect(
      gradeSingleAnswer(makeAnswer({ questionSnapshot: tkpSnapshot, selectedOptionLabel: 'C' }))
    ).toEqual({ isCorrect: false, scoreEarned: 3, maxQuestionScore: 5 });

    expect(
      gradeSingleAnswer(makeAnswer({ questionSnapshot: tkpSnapshot, selectedOptionLabel: null }))
    ).toEqual({ isCorrect: null, scoreEarned: 0, maxQuestionScore: 5 });
  });

  it('evaluates per-category passing grades strictly (all gated categories must pass)', () => {
    const tiuSnap = {
      categoryCode: 'TIU',
      categoryName: 'TIU',
      stem: '2+2',
      scoringType: 'STANDARD' as const,
      correctScore: 5,
      wrongScore: 0,
      emptyScore: 0,
      options: [
        { label: 'A', text: '4', isCorrect: true },
        { label: 'B', text: '5', isCorrect: false },
      ],
    };

    const tkpSnap = {
      categoryCode: 'TKP',
      categoryName: 'TKP',
      stem: 'Kerjasama',
      scoringType: 'WEIGHTED_OPTION' as const,
      correctScore: 5,
      wrongScore: 0,
      emptyScore: 0,
      options: [
        { label: 'A', text: 'Buruk', scoreWeight: 2 },
        { label: 'B', text: 'Terbaik', scoreWeight: 5 },
      ],
    };

    const answers = [
      makeAnswer({ categoryId: 'cat-tiu', questionSnapshot: tiuSnap, selectedOptionLabel: 'A' }),
      makeAnswer({ categoryId: 'cat-tkp', questionSnapshot: tkpSnap, selectedOptionLabel: 'A' }),
    ];

    // TIU 5 >= 5 (pass), TKP 2 < 4 (fail) => overall fail
    const failed = evaluateSession(answers, { 'cat-tiu': 5, 'cat-tkp': 4 });
    expect(failed.totalScore).toBe(7);
    expect(failed.maxPossibleScore).toBe(10);
    expect(failed.isPassed).toBe(false);
    expect(failed.categoryResults[0].isPassed).toBe(true);
    expect(failed.categoryResults[1].isPassed).toBe(false);

    // Both pass when thresholds met
    const passed = evaluateSession(answers, { 'cat-tiu': 5, 'cat-tkp': 2 });
    expect(passed.isPassed).toBe(true);

    // No passing grades => isPassed is null
    const noGate = evaluateSession(answers, {});
    expect(noGate.isPassed).toBeNull();
  });

  it('computes average time per answered question, fastest/slowest, and per-category averages', () => {
    const snap = {
      categoryCode: 'TIU',
      categoryName: 'TIU',
      stem: 'Soal',
      scoringType: 'STANDARD' as const,
      correctScore: 5,
      wrongScore: 0,
      emptyScore: 0,
      options: [
        { label: 'A', text: '1', isCorrect: true },
        { label: 'B', text: '2', isCorrect: false },
      ],
    };

    const answers = [
      makeAnswer({
        displayOrder: 1,
        categoryId: 'cat-tiu',
        questionSnapshot: snap,
        selectedOptionLabel: 'A',
        timeSpentSeconds: 30,
      }),
      makeAnswer({
        displayOrder: 2,
        categoryId: 'cat-tiu',
        questionSnapshot: snap,
        selectedOptionLabel: 'B',
        timeSpentSeconds: 90,
      }),
      makeAnswer({
        displayOrder: 3,
        categoryId: 'cat-twk',
        questionSnapshot: { ...snap, categoryCode: 'TWK', categoryName: 'TWK' },
        selectedOptionLabel: null, // kosong — tidak dihitung di rata-rata menjawab
        timeSpentSeconds: 15,
      }),
    ];

    const analytics = computeTimingAnalytics(answers, 135);
    expect(analytics.answeredCount).toBe(2);
    expect(analytics.totalTrackedSeconds).toBe(135);
    expect(analytics.avgAnsweredSeconds).toBe(60); // (30 + 90) / 2
    expect(analytics.fastestAnswered).toEqual({ displayOrder: 1, seconds: 30 });
    expect(analytics.slowestAnswered).toEqual({ displayOrder: 2, seconds: 90 });
    expect(analytics.avgSecondsByCategory['cat-tiu']).toBe(60);
    expect(analytics.avgSecondsByCategory['cat-twk']).toBeNull();
  });

  it('enforces KepmenPANRB 674/2026 Cum Laude/Diaspora cumulative >= 311 AND TIU >= 85', () => {
    const makeBulk = (catCode: string, scorePerQ: number, count: number, correctCount: number) =>
      Array.from({ length: count }, (_, i) =>
        makeAnswer({
          categoryId: `cat-${catCode}`,
          displayOrder: i + 1,
          questionSnapshot: {
            categoryCode: catCode,
            categoryName: catCode,
            stem: `${catCode}-${i}`,
            scoringType: 'STANDARD',
            correctScore: scorePerQ,
            wrongScore: 0,
            emptyScore: 0,
            options: [
              { label: 'A', text: 'Benar', isCorrect: true },
              { label: 'B', text: 'Salah', isCorrect: false },
            ],
          },
          selectedOptionLabel: i < correctCount ? 'A' : 'B',
        })
      );

    // Case 1: TWK 50 (<65 OK untuk Cum Laude), TIU 90 (>=85), TKP 175 => Total 315 (>=311) => LULUS
    const passAnswers = [
      ...makeBulk('TWK', 5, 30, 10), // 50
      ...makeBulk('TIU', 5, 35, 18), // 90
      ...makeBulk('TKP', 5, 45, 35), // 175
    ];
    const passRes = evaluateSession(passAnswers, {
      passingGradeByCategoryCode: { TWK: null, TIU: 85, TKP: null },
      cumulativePassingGrade: 311,
    });
    expect(passRes.totalScore).toBe(315);
    expect(passRes.cumulativePassed).toBe(true);
    expect(passRes.isPassed).toBe(true);

    // Case 2: Total 355 (>=311) TAPI TIU 80 (<85) => GAGAL
    const failTiuAnswers = [
      ...makeBulk('TWK', 5, 30, 20), // 100
      ...makeBulk('TIU', 5, 35, 16), // 80
      ...makeBulk('TKP', 5, 45, 35), // 175
    ];
    const failTiu = evaluateSession(failTiuAnswers, {
      passingGradeByCategoryCode: { TWK: null, TIU: 85, TKP: null },
      cumulativePassingGrade: 311,
    });
    expect(failTiu.totalScore).toBe(355);
    expect(failTiu.cumulativePassed).toBe(true);
    expect(failTiu.isPassed).toBe(false);

    // Case 3: TIU 85 (>=85) TAPI Total 295 (<311) => GAGAL
    const failCumAnswers = [
      ...makeBulk('TWK', 5, 30, 10), // 50
      ...makeBulk('TIU', 5, 35, 17), // 85
      ...makeBulk('TKP', 5, 45, 32), // 160
    ];
    const failCum = evaluateSession(failCumAnswers, {
      passingGradeByCategoryCode: { TWK: null, TIU: 85, TKP: null },
      cumulativePassingGrade: 311,
    });
    expect(failCum.totalScore).toBe(295);
    expect(failCum.cumulativePassed).toBe(false);
    expect(failCum.isPassed).toBe(false);
  });

  it('applies SKB +10% affirmation bonus capped at maxPossibleScore (KepmenPANRB 674/2026 Huruf G)', () => {
    const skbAnswers = Array.from({ length: 100 }, (_, i) =>
      makeAnswer({
        categoryId: 'cat-skb',
        questionSnapshot: {
          categoryCode: 'SKB',
          categoryName: 'SKB',
          stem: `SKB-${i}`,
          scoringType: 'STANDARD',
          correctScore: 5,
          wrongScore: 0,
          emptyScore: 0,
          options: [
            { label: 'A', text: 'Benar', isCorrect: true },
            { label: 'B', text: 'Salah', isCorrect: false },
          ],
        },
        selectedOptionLabel: i < 94 ? 'A' : 'B', // raw = 470 / 500
      })
    );

    const res = evaluateSession(skbAnswers, { bonusPercentOfMax: 10 });
    expect(res.rawScore).toBe(470);
    expect(res.maxPossibleScore).toBe(500);
    expect(res.bonusScore).toBe(30); // 10% = 50, tetapi dibatasi cap maks 500 -> +30
    expect(res.totalScore).toBe(500);
  });

  it('computes per-topic analytics sorted from weakest to strongest', () => {
    const mk = (topic: string, correct: boolean) =>
      makeAnswer({
        categoryId: 'cat-tiu',
        questionSnapshot: {
          categoryCode: 'TIU',
          categoryName: 'TIU',
          topic,
          stem: 'q',
          scoringType: 'STANDARD',
          correctScore: 5,
          wrongScore: 0,
          emptyScore: 0,
          options: [
            { label: 'A', text: 'Ya', isCorrect: true },
            { label: 'B', text: 'Tidak', isCorrect: false },
          ],
        },
        selectedOptionLabel: correct ? 'A' : 'B',
        isCorrect: correct,
        scoreEarned: correct ? 5 : 0,
      });

    const topics = computeTopicAnalytics([
      mk('Verbal - Silogisme', true),
      mk('Verbal - Penalaran Induktif', false),
      mk('Figural - Serial', true),
      mk('Figural - Serial', false),
    ]);

    expect(topics[0].topic).toBe('Verbal - Penalaran Induktif');
    expect(topics[0].accuracyPercent).toBe(0);
    expect(topics[1].topic).toBe('Figural - Serial');
    expect(topics[1].accuracyPercent).toBe(50);
    expect(topics[2].topic).toBe('Verbal - Silogisme');
    expect(topics[2].accuracyPercent).toBe(100);
  });

  it('computes simulated IQ score & classification accurately across bands', () => {
    expect(computeIqEstimate(0, 12)).toMatchObject({ estimatedIq: 70, classification: 'Perlu Latihan Lanjut' });
    expect(computeIqEstimate(6, 12)).toMatchObject({ estimatedIq: 100, classification: 'Rata-rata' });
    expect(computeIqEstimate(8, 12)).toMatchObject({ estimatedIq: 113, classification: 'Di Atas Rata-rata' });
    expect(computeIqEstimate(10, 12)).toMatchObject({ estimatedIq: 127, classification: 'Superior' });
    expect(computeIqEstimate(12, 12)).toMatchObject({ estimatedIq: 140, classification: 'Sangat Superior' });
  });

  it('computes simulated UTBK-SNBT scaled score (200-1000) and detects exam domains', () => {
    expect(computeUtbkScaledScore(0, 14)).toMatchObject({ scaledScore: 200, bandLabel: 'Perlu Penguatan' });
    expect(computeUtbkScaledScore(7, 14)).toMatchObject({ scaledScore: 600, bandLabel: 'Cukup Baik' });
    expect(computeUtbkScaledScore(11, 14)).toMatchObject({ scaledScore: 829, bandLabel: 'Sangat Kompetitif' });
    expect(computeUtbkScaledScore(14, 14)).toMatchObject({ scaledScore: 1000, bandLabel: 'Sangat Kompetitif' });

    expect(detectExamDomain('CPNS SKD')).toBe('CPNS_SKD');
    expect(detectExamDomain('CPNS SKB')).toBe('CPNS_SKB');
    expect(detectExamDomain('UTBK-SNBT')).toBe('UTBK');
    expect(detectExamDomain('Tes IQ')).toBe('TES_IQ');
    expect(detectExamDomain('Latihan Umum')).toBe('OTHER');
  });
});
