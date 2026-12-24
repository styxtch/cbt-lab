import { getCpnsPresetById, type CpnsFormationPresetId } from '../constants/cpns2026';
import { db, requestPersistentStorage } from '../db/database';
import type {
  ActiveRunnerQuestion,
  Category,
  ExamRunnerUiMode,
  ExamSession,
  Question,
  SessionAnswer,
} from '../db/types';
import { sessionRepo } from '../repositories/sessionRepo';
import { evaluateSession } from './scoringEngine';
import { shuffleArray } from '../utils/shuffle';

export interface CreatePackageSessionInput {
  mode: 'PACKAGE';
  packageId: string;
  durationMinutes?: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  allowPause?: boolean;
  runnerUiMode?: ExamRunnerUiMode;
  participantName?: string;
  formationPresetId?: CpnsFormationPresetId;
  skbBonusPercent?: number;
}

export interface CreateCustomSessionInput {
  mode: 'CUSTOM';
  examGroupId: string;
  title?: string;
  categorySelections: Array<{
    categoryId: string;
    count: number;
  }>;
  durationMinutes: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  allowPause?: boolean;
  runnerUiMode?: ExamRunnerUiMode;
  participantName?: string;
  formationPresetId?: CpnsFormationPresetId;
  skbBonusPercent?: number;
}

export type CreateExamSessionInput = CreatePackageSessionInput | CreateCustomSessionInput;

const DISPLAY_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export function projectActiveRunnerQuestions(answers: SessionAnswer[]): ActiveRunnerQuestion[] {
  return answers.map((ans) => {
    const optMap = new Map(ans.questionSnapshot.options.map((o) => [o.label, o]));
    const orderedLabels =
      ans.optionOrder.length > 0
        ? ans.optionOrder
        : ans.questionSnapshot.options.map((o) => o.label);

    const options = orderedLabels
      .map((origLabel, index) => {
        const raw = optMap.get(origLabel);
        if (!raw) return null;
        return {
          originalLabel: raw.label,
          displayLabel: DISPLAY_LABELS[index] ?? raw.label,
          text: raw.text,
          imageUrl: raw.imageUrl,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return {
      answerId: ans.id,
      displayOrder: ans.displayOrder,
      categoryId: ans.categoryId,
      categoryCode: ans.questionSnapshot.categoryCode,
      categoryName: ans.questionSnapshot.categoryName,
      topic: ans.questionSnapshot.topic,
      scoringType: ans.questionSnapshot.scoringType,
      stem: ans.questionSnapshot.stem,
      imageUrl: ans.questionSnapshot.imageUrl,
      options,
      selectedOptionLabel: ans.selectedOptionLabel,
      isFlagged: ans.isFlagged,
      timeSpentSeconds: ans.timeSpentSeconds ?? 0,
    };
  });
}

export async function createExamSession(input: CreateExamSessionInput): Promise<ExamSession> {
  const now = Date.now();
  let selectedQuestions: Question[] = [];
  let title = '';
  let examGroupId = '';
  let packageId: string | null = null;
  let durationMinutes = 30;
  let categoryMap = new Map<string, Category>();

  if (input.mode === 'PACKAGE') {
    const pkg = await db.packages.get(input.packageId);
    if (!pkg) {
      throw new Error('Paket soal tidak ditemukan.');
    }
    const questions = (await db.questions.where('packageId').equals(pkg.id).toArray()).sort(
      (a, b) => a.createdAt - b.createdAt
    );
    if (questions.length === 0) {
      throw new Error('Paket soal tidak memiliki pertanyaan.');
    }
    const categories = await db.categories.where('examGroupId').equals(pkg.examGroupId).toArray();
    categoryMap = new Map(categories.map((c) => [c.id, c]));

    // Urutkan mengikuti urutan kategori di paket (misal TWK -> TIU -> TKP), acak di dalam kategori jika shuffleQuestions=true
    const orderedIds = pkg.categoryRules.map((r) => r.categoryId);
    const byCat = new Map<string, Question[]>();
    for (const q of questions) {
      const list = byCat.get(q.categoryId) ?? [];
      list.push(q);
      byCat.set(q.categoryId, list);
    }

    const combined: Question[] = [];
    const seenCats = new Set<string>();
    for (const catId of orderedIds) {
      const groupQs = byCat.get(catId) ?? [];
      combined.push(...(input.shuffleQuestions ? shuffleArray(groupQs) : groupQs));
      seenCats.add(catId);
    }
    for (const [catId, groupQs] of byCat.entries()) {
      if (!seenCats.has(catId)) {
        combined.push(...(input.shuffleQuestions ? shuffleArray(groupQs) : groupQs));
      }
    }

    selectedQuestions = combined;
    title = pkg.title;
    examGroupId = pkg.examGroupId;
    packageId = pkg.id;
    durationMinutes = Math.max(1, input.durationMinutes ?? pkg.defaultDurationMinutes);
  } else {
    const group = await db.examGroups.get(input.examGroupId);
    if (!group) {
      throw new Error('Jenis ujian tidak ditemukan.');
    }
    const categories = await db.categories.where('examGroupId').equals(group.id).toArray();
    categoryMap = new Map(categories.map((c) => [c.id, c]));

    const validSelections = input.categorySelections.filter((s) => s.count > 0);
    if (validSelections.length === 0) {
      throw new Error('Pilih minimal 1 kategori dengan jumlah soal lebih dari 0.');
    }

    const picked: Question[] = [];
    const chosenCatNames: string[] = [];

    for (const sel of validSelections) {
      const catQuestions = await db.questions.where('categoryId').equals(sel.categoryId).toArray();
      if (catQuestions.length === 0) continue;
      const pool = shuffleArray(catQuestions);
      picked.push(...pool.slice(0, Math.min(sel.count, pool.length)));
      const cat = categoryMap.get(sel.categoryId);
      if (cat) chosenCatNames.push(cat.code);
    }

    if (picked.length === 0) {
      throw new Error('Tidak ditemukan soal yang tersedia untuk kategori terpilih.');
    }

    selectedQuestions = input.shuffleQuestions ? shuffleArray(picked) : picked;
    examGroupId = group.id;
    durationMinutes = Math.max(1, input.durationMinutes);
    title =
      input.title?.trim() ||
      `Latihan Custom ${group.name} (${chosenCatNames.slice(0, 4).join(', ')})`;
  }

  const sessionId = crypto.randomUUID();
  const durationSeconds = Math.round(durationMinutes * 60);

  let maxPossibleScore = 0;
  const answers: SessionAnswer[] = selectedQuestions.map((q, index) => {
    const cat = categoryMap.get(q.categoryId);
    const originalLabels = q.options.map((o) => o.label);
    const optionOrder = input.shuffleOptions ? shuffleArray(originalLabels) : originalLabels;

    if (q.scoringType === 'WEIGHTED_OPTION') {
      const maxW = Math.max(...q.options.map((o) => o.scoreWeight ?? 0), 0);
      maxPossibleScore += maxW;
    } else {
      maxPossibleScore += q.correctScore;
    }

    return {
      id: crypto.randomUUID(),
      sessionId,
      questionId: q.id,
      categoryId: q.categoryId,
      displayOrder: index + 1,
      optionOrder,
      questionSnapshot: {
        categoryCode: cat?.code ?? 'UMUM',
        categoryName: cat?.name ?? 'Umum',
        topic: q.topic,
        stem: q.stem,
        imageUrl: q.imageUrl,
        scoringType: q.scoringType,
        correctScore: q.correctScore,
        wrongScore: q.wrongScore,
        emptyScore: q.emptyScore,
        options: q.options.map((o) => ({ ...o })),
        explanation: q.explanation,
      },
      selectedOptionLabel: null,
      isFlagged: false,
      isCorrect: null,
      scoreEarned: null,
      timeSpentSeconds: 0,
      answeredAt: null,
    };
  });

  const presetId: CpnsFormationPresetId = input.formationPresetId ?? 'PACKAGE_DEFAULT';
  const preset = getCpnsPresetById(presetId);

  let cumulativePassingGrade: number | null = null;
  let categoryPassingGradesByCode: Record<string, number | null> | undefined = undefined;
  let formationPresetLabel: string | undefined = undefined;

  if (presetId !== 'PACKAGE_DEFAULT') {
    formationPresetLabel = preset.shortLabel;
    cumulativePassingGrade = preset.cumulativePassingGrade;
    categoryPassingGradesByCode = { ...preset.categoryPassingGradesByCode };
  } else if (packageId) {
    const pkg = await db.packages.get(packageId);
    cumulativePassingGrade = pkg?.cumulativePassingGrade ?? null;
  }

  const session: ExamSession = {
    id: sessionId,
    packageId,
    examGroupId,
    title,
    mode: input.mode,
    status: 'IN_PROGRESS',
    durationSeconds,
    remainingSeconds: durationSeconds,
    startedAt: now,
    lastTickAt: now,
    submittedAt: null,
    shuffleQuestions: input.shuffleQuestions,
    shuffleOptions: input.shuffleOptions,
    allowPause: Boolean(input.allowPause),
    isPaused: false,
    runnerUiMode: input.runnerUiMode ?? 'MODERN',
    participantName: input.participantName?.trim() || undefined,
    formationPresetId: presetId,
    formationPresetLabel,
    cumulativePassingGrade,
    categoryPassingGradesByCode,
    skbBonusPercent: preset.supportsSkbBonus ? Math.max(0, input.skbBonusPercent ?? 0) : 0,
    rawScore: null,
    bonusScore: 0,
    totalQuestions: answers.length,
    totalScore: null,
    maxPossibleScore,
    isPassed: null,
    cumulativePassed: null,
    categoryResults: [],
  };

  await sessionRepo.createWithAnswers(session, answers);
  await requestPersistentStorage();
  return session;
}

export async function submitExamSession(
  sessionId: string,
  options: { overrideRemainingSeconds?: number } = {}
): Promise<ExamSession> {
  const session = await sessionRepo.getById(sessionId);
  if (!session) {
    throw new Error('Sesi ujian tidak ditemukan.');
  }
  if (session.status === 'SUBMITTED') {
    return session;
  }

  const answers = await sessionRepo.getAnswersBySession(sessionId);

  // Kumpulkan passing grade:
  // 1) Jika sesi memakai preset CPNS 2026 (selain PACKAGE_DEFAULT), gunakan aturan preset (by code & kumulatif).
  // 2) Jika PACKAGE_DEFAULT, gunakan aturan paket (per kategori & kumulatif paket).
  const passingGradeByCatId: Record<string, number | null> = {};
  let passingGradeByCode: Record<string, number | null> = {};
  let cumulativePG: number | null = session.cumulativePassingGrade ?? null;

  if (session.formationPresetId && session.formationPresetId !== 'PACKAGE_DEFAULT') {
    passingGradeByCode = { ...(session.categoryPassingGradesByCode ?? {}) };
  } else if (session.packageId) {
    const pkg = await db.packages.get(session.packageId);
    if (pkg) {
      for (const rule of pkg.categoryRules) {
        passingGradeByCatId[rule.categoryId] = rule.passingGrade;
      }
      if (cumulativePG === null && pkg.cumulativePassingGrade !== undefined) {
        cumulativePG = pkg.cumulativePassingGrade;
      }
    }
  }

  const evaluation = evaluateSession(answers, {
    passingGradeByCategoryId: passingGradeByCatId,
    passingGradeByCategoryCode: passingGradeByCode,
    cumulativePassingGrade: cumulativePG,
    bonusPercentOfMax: session.skbBonusPercent ?? 0,
  });
  const now = Date.now();
  const remainingSeconds =
    options.overrideRemainingSeconds !== undefined
      ? Math.max(0, Math.floor(options.overrideRemainingSeconds))
      : Math.max(0, session.remainingSeconds);

  const updatedSession: ExamSession = {
    ...session,
    status: 'SUBMITTED',
    isPaused: false,
    remainingSeconds,
    lastTickAt: now,
    submittedAt: now,
    rawScore: evaluation.rawScore,
    bonusScore: evaluation.bonusScore,
    totalScore: evaluation.totalScore,
    maxPossibleScore: evaluation.maxPossibleScore,
    cumulativePassingGrade: cumulativePG,
    cumulativePassed: evaluation.cumulativePassed,
    isPassed: evaluation.isPassed,
    categoryResults: evaluation.categoryResults,
  };

  await db.transaction('rw', [db.sessions, db.sessionAnswers], async () => {
    await db.sessions.put(updatedSession);
    for (const graded of evaluation.gradedAnswers) {
      await db.sessionAnswers.update(graded.answerId, {
        isCorrect: graded.isCorrect,
        scoreEarned: graded.scoreEarned,
      });
    }
  });

  return updatedSession;
}

export interface ResolvedSessionResult {
  session: ExamSession;
  answers: SessionAnswer[];
  autoSubmitted: boolean;
}

export async function resolveSessionState(
  sessionId: string,
  nowTimestamp = Date.now()
): Promise<ResolvedSessionResult> {
  const session = await sessionRepo.getById(sessionId);
  if (!session) {
    throw new Error('Sesi ujian tidak ditemukan.');
  }

  if (session.status === 'SUBMITTED') {
    const answers = await sessionRepo.getAnswersBySession(sessionId);
    return { session, answers, autoSubmitted: false };
  }

  // Jika sesi diizinkan jeda dan sedang dijeda, jangan kurangi sisa waktu saat tab tertutup
  if (session.allowPause && session.isPaused) {
    const synced: ExamSession = { ...session, lastTickAt: nowTimestamp };
    await sessionRepo.updateSession(sessionId, { lastTickAt: nowTimestamp });
    const answers = await sessionRepo.getAnswersBySession(sessionId);
    return { session: synced, answers, autoSubmitted: false };
  }

  const elapsedSec = Math.max(0, Math.floor((nowTimestamp - session.lastTickAt) / 1000));
  const effectiveRemaining = Math.max(0, session.remainingSeconds - elapsedSec);

  if (effectiveRemaining === 0) {
    const submitted = await submitExamSession(sessionId, { overrideRemainingSeconds: 0 });
    const answers = await sessionRepo.getAnswersBySession(sessionId);
    return { session: submitted, answers, autoSubmitted: true };
  }

  const synced: ExamSession = {
    ...session,
    remainingSeconds: effectiveRemaining,
    lastTickAt: nowTimestamp,
  };
  await sessionRepo.updateSession(sessionId, {
    remainingSeconds: effectiveRemaining,
    lastTickAt: nowTimestamp,
  });

  const answers = await sessionRepo.getAnswersBySession(sessionId);
  return { session: synced, answers, autoSubmitted: false };
}

export async function reconcileExpiredSessions(nowTimestamp = Date.now()): Promise<ExamSession[]> {
  const active = await sessionRepo.listInProgress();
  const autoSubmittedList: ExamSession[] = [];

  for (const session of active) {
    if (session.allowPause && session.isPaused) {
      continue;
    }
    const elapsedSec = Math.max(0, Math.floor((nowTimestamp - session.lastTickAt) / 1000));
    const effectiveRemaining = Math.max(0, session.remainingSeconds - elapsedSec);
    if (effectiveRemaining === 0) {
      const submitted = await submitExamSession(session.id, { overrideRemainingSeconds: 0 });
      autoSubmittedList.push(submitted);
    }
  }

  return autoSubmittedList;
}
