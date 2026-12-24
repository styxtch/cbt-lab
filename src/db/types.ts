import type { CpnsFormationPresetId } from '../constants/cpns2026';

export type ScoringType = 'STANDARD' | 'WEIGHTED_OPTION';
export type SessionMode = 'PACKAGE' | 'CUSTOM';
export type SessionStatus = 'IN_PROGRESS' | 'SUBMITTED';
export type SourceFormat = 'JSON' | 'CSV' | 'XLSX' | 'ZIP' | 'DEMO' | 'MANUAL';
export type ExamRunnerUiMode = 'MODERN' | 'BKN_CAT';

export interface ExamGroup {
  id: string;
  name: string;
  slug: string;
  description?: string;
  createdAt: number;
}

export interface Category {
  id: string;
  examGroupId: string;
  parentId: string | null;
  code: string;
  name: string;
  defaultScoringType: ScoringType;
  defaultCorrectScore: number;
  defaultWrongScore: number;
  defaultPassingGrade: number | null;
  createdAt: number;
}

export interface PackageCategoryRule {
  categoryId: string;
  categoryCode: string;
  categoryName: string;
  passingGrade: number | null;
  questionCount: number;
}

export interface ExamPackage {
  id: string;
  examGroupId: string;
  title: string;
  description?: string;
  defaultDurationMinutes: number;
  cumulativePassingGrade?: number | null;
  categoryRules: PackageCategoryRule[];
  sourceFormat: SourceFormat;
  isDemo?: boolean;
  createdAt: number;
}

export interface QuestionOption {
  label: string; // "A" | "B" | "C" | "D" | "E"
  text: string;
  imageUrl?: string;
  isCorrect?: boolean;
  scoreWeight?: number;
}

export interface Question {
  id: string;
  packageId: string;
  categoryId: string;
  topic?: string;
  stem: string;
  imageUrl?: string;
  scoringType: ScoringType;
  correctScore: number;
  wrongScore: number;
  emptyScore: number;
  options: QuestionOption[];
  explanation?: string;
  createdAt: number;
}

export interface QuestionSnapshot {
  categoryCode: string;
  categoryName: string;
  topic?: string;
  stem: string;
  imageUrl?: string;
  scoringType: ScoringType;
  correctScore: number;
  wrongScore: number;
  emptyScore: number;
  options: QuestionOption[];
  explanation?: string;
}

export interface CategoryResult {
  categoryId: string;
  categoryCode: string;
  categoryName: string;
  scoringType: ScoringType;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  wrongCount: number;
  emptyCount: number;
  scoreEarned: number;
  maxPossibleScore: number;
  passingGrade: number | null;
  isPassed: boolean | null;
}

export interface ExamSession {
  id: string;
  packageId: string | null;
  examGroupId: string;
  title: string;
  mode: SessionMode;
  status: SessionStatus;
  durationSeconds: number;
  remainingSeconds: number;
  startedAt: number;
  lastTickAt: number;
  submittedAt: number | null;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  allowPause?: boolean;
  isPaused?: boolean;
  runnerUiMode?: ExamRunnerUiMode;
  participantName?: string;
  formationPresetId?: CpnsFormationPresetId;
  formationPresetLabel?: string;
  cumulativePassingGrade?: number | null;
  categoryPassingGradesByCode?: Record<string, number | null>;
  skbBonusPercent?: number;
  rawScore?: number | null;
  bonusScore?: number;
  totalQuestions: number;
  totalScore: number | null;
  maxPossibleScore: number;
  isPassed: boolean | null;
  cumulativePassed?: boolean | null;
  categoryResults: CategoryResult[];
}

export interface SessionAnswer {
  id: string;
  sessionId: string;
  questionId: string;
  categoryId: string;
  displayOrder: number;
  optionOrder: string[];
  questionSnapshot: QuestionSnapshot;
  selectedOptionLabel: string | null;
  isFlagged: boolean;
  isCorrect: boolean | null;
  scoreEarned: number | null;
  timeSpentSeconds: number;
  answeredAt: number | null;
}

/**
 * View model aman untuk ruang ujian aktif (tidak mengekspos isCorrect, scoreWeight, explanation)
 */
export interface ActiveRunnerOption {
  originalLabel: string;
  displayLabel: string;
  text: string;
  imageUrl?: string;
}

export interface ActiveRunnerQuestion {
  answerId: string;
  displayOrder: number;
  categoryId: string;
  categoryCode: string;
  categoryName: string;
  topic?: string;
  scoringType: ScoringType;
  stem: string;
  imageUrl?: string;
  options: ActiveRunnerOption[];
  selectedOptionLabel: string | null;
  isFlagged: boolean;
  timeSpentSeconds: number;
}
