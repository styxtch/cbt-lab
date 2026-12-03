import type { CategoryResult, SessionAnswer } from '../db/types';

export interface SingleGradeResult {
  isCorrect: boolean | null;
  scoreEarned: number;
  maxQuestionScore: number;
}

export function gradeSingleAnswer(answer: SessionAnswer): SingleGradeResult {
  const { questionSnapshot, selectedOptionLabel } = answer;

  if (questionSnapshot.scoringType === 'WEIGHTED_OPTION') {
    const weights = questionSnapshot.options.map((o) => o.scoreWeight ?? 0);
    const maxWeight = weights.length > 0 ? Math.max(...weights) : 0;

    if (!selectedOptionLabel) {
      return {
        isCorrect: null,
        scoreEarned: 0,
        maxQuestionScore: maxWeight,
      };
    }

    const chosen = questionSnapshot.options.find(
      (o) => o.label.toUpperCase() === selectedOptionLabel.toUpperCase()
    );
    const weight = chosen?.scoreWeight ?? 0;

    return {
      isCorrect: maxWeight > 0 && weight === maxWeight,
      scoreEarned: weight,
      maxQuestionScore: maxWeight,
    };
  }

  // STANDARD (Benar / Salah / Sistem Minus / Kosong)
  const maxQuestionScore = questionSnapshot.correctScore;

  if (!selectedOptionLabel) {
    return {
      isCorrect: null,
      scoreEarned: questionSnapshot.emptyScore ?? 0,
      maxQuestionScore,
    };
  }

  const chosen = questionSnapshot.options.find(
    (o) => o.label.toUpperCase() === selectedOptionLabel.toUpperCase()
  );
  const correct = Boolean(chosen?.isCorrect);

  return {
    isCorrect: correct,
    scoreEarned: correct ? questionSnapshot.correctScore : questionSnapshot.wrongScore,
    maxQuestionScore,
  };
}

export interface SessionEvaluationOptions {
  passingGradeByCategoryId?: Record<string, number | null>;
  passingGradeByCategoryCode?: Record<string, number | null>;
  cumulativePassingGrade?: number | null;
  bonusPercentOfMax?: number;
}

export interface SessionEvaluationResult {
  gradedAnswers: Array<{
    answerId: string;
    isCorrect: boolean | null;
    scoreEarned: number;
  }>;
  categoryResults: CategoryResult[];
  rawScore: number;
  bonusScore: number;
  totalScore: number;
  maxPossibleScore: number;
  cumulativePassed: boolean | null;
  isPassed: boolean | null;
}

export function evaluateSession(
  answers: SessionAnswer[],
  optionsOrCategoryIdMap: SessionEvaluationOptions | Record<string, number | null> = {}
): SessionEvaluationResult {
  // Kompatibilitas mundur: argumen kedua bisa berupa map categoryId langsung atau objek opsi lengkap
  const isOptionsObj =
    'passingGradeByCategoryId' in optionsOrCategoryIdMap ||
    'passingGradeByCategoryCode' in optionsOrCategoryIdMap ||
    'cumulativePassingGrade' in optionsOrCategoryIdMap ||
    'bonusPercentOfMax' in optionsOrCategoryIdMap;

  const opts: SessionEvaluationOptions = isOptionsObj
    ? (optionsOrCategoryIdMap as SessionEvaluationOptions)
    : { passingGradeByCategoryId: optionsOrCategoryIdMap as Record<string, number | null> };

  const pgById = opts.passingGradeByCategoryId ?? {};
  const pgByCode = opts.passingGradeByCategoryCode ?? {};
  const cumulativePG = opts.cumulativePassingGrade ?? null;
  const bonusPercent = Math.max(0, opts.bonusPercentOfMax ?? 0);

  const gradedAnswers: SessionEvaluationResult['gradedAnswers'] = [];
  const categoryOrder: string[] = [];
  const categoryMap = new Map<string, CategoryResult>();

  let rawScore = 0;
  let maxPossibleScore = 0;

  for (const answer of answers) {
    const graded = gradeSingleAnswer(answer);
    gradedAnswers.push({
      answerId: answer.id,
      isCorrect: graded.isCorrect,
      scoreEarned: graded.scoreEarned,
    });

    rawScore += graded.scoreEarned;
    maxPossibleScore += graded.maxQuestionScore;

    let catResult = categoryMap.get(answer.categoryId);
    if (!catResult) {
      categoryOrder.push(answer.categoryId);
      const upperCode = answer.questionSnapshot.categoryCode.toUpperCase();
      let passingGrade: number | null = null;
      if (upperCode in pgByCode) {
        passingGrade = pgByCode[upperCode];
      } else if (answer.categoryId in pgById) {
        passingGrade = pgById[answer.categoryId];
      }

      catResult = {
        categoryId: answer.categoryId,
        categoryCode: answer.questionSnapshot.categoryCode,
        categoryName: answer.questionSnapshot.categoryName,
        scoringType: answer.questionSnapshot.scoringType,
        totalQuestions: 0,
        answeredCount: 0,
        correctCount: 0,
        wrongCount: 0,
        emptyCount: 0,
        scoreEarned: 0,
        maxPossibleScore: 0,
        passingGrade,
        isPassed: null,
      };
      categoryMap.set(answer.categoryId, catResult);
    }

    catResult.totalQuestions += 1;
    catResult.scoreEarned += graded.scoreEarned;
    catResult.maxPossibleScore += graded.maxQuestionScore;

    if (!answer.selectedOptionLabel) {
      catResult.emptyCount += 1;
    } else {
      catResult.answeredCount += 1;
      if (graded.isCorrect) {
        catResult.correctCount += 1;
      } else {
        catResult.wrongCount += 1;
      }
    }
  }

  // Afirmasi SKB (KepmenPANRB 674/2026 Lampiran I Huruf G angka 6-7):
  // Penambahan +10% dari nilai maksimal SKB, nilai akhir paling tinggi sebesar nilai maksimal SKB
  let bonusScore = 0;
  let totalScore = rawScore;
  if (bonusPercent > 0 && maxPossibleScore > 0) {
    const potentialBonus = Math.round((maxPossibleScore * bonusPercent) / 100);
    const cappedTotal = Math.min(maxPossibleScore, rawScore + potentialBonus);
    bonusScore = Math.max(0, cappedTotal - rawScore);
    totalScore = cappedTotal;
  }

  const categoryResults: CategoryResult[] = categoryOrder.map((catId) => {
    const res = categoryMap.get(catId)!;
    const isPassed = res.passingGrade !== null ? res.scoreEarned >= res.passingGrade : null;
    return { ...res, isPassed };
  });

  const categoriesWithGate = categoryResults.filter((c) => c.passingGrade !== null);
  const cumulativePassed = cumulativePG !== null ? totalScore >= cumulativePG : null;

  let isPassed: boolean | null = null;
  if (categoriesWithGate.length > 0 || cumulativePassed !== null) {
    const allCatsOk = categoriesWithGate.every((c) => c.isPassed === true);
    const cumOk = cumulativePassed !== false;
    isPassed = allCatsOk && cumOk;
  }

  return {
    gradedAnswers,
    categoryResults,
    rawScore,
    bonusScore,
    totalScore,
    maxPossibleScore,
    cumulativePassed,
    isPassed,
  };
}

export interface TimingAnalytics {
  answeredCount: number;
  totalTrackedSeconds: number;
  avgAnsweredSeconds: number | null;
  avgAllSeconds: number;
  fastestAnswered: { displayOrder: number; seconds: number } | null;
  slowestAnswered: { displayOrder: number; seconds: number } | null;
  avgSecondsByCategory: Record<string, number | null>;
}

export function computeTimingAnalytics(
  answers: SessionAnswer[],
  fallbackElapsedSeconds = 0
): TimingAnalytics {
  const answered = answers.filter((a) => a.selectedOptionLabel !== null);
  const totalTrackedSeconds = answers.reduce((sum, a) => sum + (a.timeSpentSeconds ?? 0), 0);
  const hasPerQuestionTracking = totalTrackedSeconds > 0;

  let avgAnsweredSeconds: number | null = null;
  if (answered.length > 0) {
    if (hasPerQuestionTracking) {
      const answeredTotal = answered.reduce((sum, a) => sum + (a.timeSpentSeconds ?? 0), 0);
      avgAnsweredSeconds = answeredTotal / answered.length;
    } else if (fallbackElapsedSeconds > 0) {
      avgAnsweredSeconds = fallbackElapsedSeconds / answered.length;
    } else {
      avgAnsweredSeconds = 0;
    }
  }

  const effectiveTotal = hasPerQuestionTracking ? totalTrackedSeconds : fallbackElapsedSeconds;
  const avgAllSeconds = answers.length > 0 ? effectiveTotal / answers.length : 0;

  let fastestAnswered: TimingAnalytics['fastestAnswered'] = null;
  let slowestAnswered: TimingAnalytics['slowestAnswered'] = null;

  if (hasPerQuestionTracking && answered.length > 0) {
    for (const a of answered) {
      const secs = a.timeSpentSeconds ?? 0;
      if (!fastestAnswered || secs < fastestAnswered.seconds) {
        fastestAnswered = { displayOrder: a.displayOrder, seconds: secs };
      }
      if (!slowestAnswered || secs > slowestAnswered.seconds) {
        slowestAnswered = { displayOrder: a.displayOrder, seconds: secs };
      }
    }
  }

  const avgSecondsByCategory: Record<string, number | null> = {};
  const byCat = new Map<string, SessionAnswer[]>();
  for (const a of answers) {
    const list = byCat.get(a.categoryId) ?? [];
    list.push(a);
    byCat.set(a.categoryId, list);
  }

  for (const [catId, list] of byCat.entries()) {
    if (!hasPerQuestionTracking) {
      avgSecondsByCategory[catId] = null;
      continue;
    }
    const catAnswered = list.filter((a) => a.selectedOptionLabel !== null);
    if (catAnswered.length === 0) {
      avgSecondsByCategory[catId] = null;
    } else {
      const catSum = catAnswered.reduce((s, a) => s + (a.timeSpentSeconds ?? 0), 0);
      avgSecondsByCategory[catId] = catSum / catAnswered.length;
    }
  }

  return {
    answeredCount: answered.length,
    totalTrackedSeconds,
    avgAnsweredSeconds,
    avgAllSeconds,
    fastestAnswered,
    slowestAnswered,
    avgSecondsByCategory,
  };
}

export interface TopicAnalyticsItem {
  categoryCode: string;
  categoryName: string;
  topic: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  emptyCount: number;
  scoreEarned: number;
  maxScore: number;
  accuracyPercent: number;
}

export function computeTopicAnalytics(answers: SessionAnswer[]): TopicAnalyticsItem[] {
  const map = new Map<string, TopicAnalyticsItem>();

  for (const ans of answers) {
    const topic = ans.questionSnapshot.topic?.trim();
    if (!topic) continue;

    const key = `${ans.questionSnapshot.categoryCode}::${topic.toLowerCase()}`;
    let item = map.get(key);
    if (!item) {
      item = {
        categoryCode: ans.questionSnapshot.categoryCode,
        categoryName: ans.questionSnapshot.categoryName,
        topic,
        totalQuestions: 0,
        correctCount: 0,
        wrongCount: 0,
        emptyCount: 0,
        scoreEarned: 0,
        maxScore: 0,
        accuracyPercent: 0,
      };
      map.set(key, item);
    }

    const graded = gradeSingleAnswer(ans);
    item.totalQuestions += 1;
    item.scoreEarned += ans.scoreEarned ?? graded.scoreEarned;
    item.maxScore += graded.maxQuestionScore;

    if (!ans.selectedOptionLabel) {
      item.emptyCount += 1;
    } else if (ans.isCorrect ?? graded.isCorrect) {
      item.correctCount += 1;
    } else {
      item.wrongCount += 1;
    }
  }

  const list = Array.from(map.values()).map((item) => ({
    ...item,
    accuracyPercent:
      item.maxScore > 0 ? Math.max(0, Math.round((item.scoreEarned / item.maxScore) * 100)) : 0,
  }));

  // Urutkan dari capaian terendah ke tertinggi agar kelemahan kisi-kisi langsung terlihat
  return list.sort((a, b) => a.accuracyPercent - b.accuracyPercent || a.categoryCode.localeCompare(b.categoryCode));
}

export interface IqEstimateResult {
  estimatedIq: number;
  accuracyPercent: number;
  classification: string;
  tone: 'success' | 'primary' | 'neutral' | 'warning' | 'danger';
}

/**
 * Estimasi skor IQ simulasi latihan berbasis akurasi (skala 70–140, median 100 di 50% benar).
 * Bersifat simulasi latihan mandiri, bukan hasil asesmen psikometri klinis resmi.
 */
export function computeIqEstimate(correctCount: number, totalQuestions: number): IqEstimateResult {
  const ratio = totalQuestions > 0 ? Math.max(0, Math.min(1, correctCount / totalQuestions)) : 0;
  const accuracyPercent = Math.round(ratio * 100);

  const rawIq =
    ratio <= 0.5
      ? 70 + (ratio / 0.5) * 30
      : 100 + ((ratio - 0.5) / 0.5) * 40;
  const estimatedIq = Math.round(rawIq);

  let classification = 'Perlu Latihan Lanjut';
  let tone: IqEstimateResult['tone'] = 'danger';

  if (estimatedIq >= 130) {
    classification = 'Sangat Superior';
    tone = 'success';
  } else if (estimatedIq >= 120) {
    classification = 'Superior';
    tone = 'success';
  } else if (estimatedIq >= 110) {
    classification = 'Di Atas Rata-rata';
    tone = 'primary';
  } else if (estimatedIq >= 90) {
    classification = 'Rata-rata';
    tone = 'neutral';
  } else if (estimatedIq >= 80) {
    classification = 'Di Bawah Rata-rata';
    tone = 'warning';
  }

  return {
    estimatedIq,
    accuracyPercent,
    classification,
    tone,
  };
}

export interface UtbkEstimateResult {
  scaledScore: number;
  accuracyPercent: number;
  bandLabel: string;
  tone: 'success' | 'primary' | 'warning' | 'danger';
}

/**
 * Estimasi skor UTBK-SNBT simulasi skala 200–1000 berbasis rasio capaian skor.
 * UTBK resmi menggunakan pembobotan IRT nasional lintas peserta.
 */
export function computeUtbkScaledScore(
  scoreEarned: number,
  maxPossibleScore: number
): UtbkEstimateResult {
  const ratio =
    maxPossibleScore > 0 ? Math.max(0, Math.min(1, scoreEarned / maxPossibleScore)) : 0;
  const accuracyPercent = Math.round(ratio * 100);
  const scaledScore = maxPossibleScore > 0 ? Math.round(200 + ratio * 800) : 200;

  let bandLabel = 'Perlu Penguatan';
  let tone: UtbkEstimateResult['tone'] = 'danger';

  if (scaledScore >= 750) {
    bandLabel = 'Sangat Kompetitif';
    tone = 'success';
  } else if (scaledScore >= 620) {
    bandLabel = 'Kompetitif';
    tone = 'primary';
  } else if (scaledScore >= 500) {
    bandLabel = 'Cukup Baik';
    tone = 'warning';
  }

  return {
    scaledScore,
    accuracyPercent,
    bandLabel,
    tone,
  };
}
