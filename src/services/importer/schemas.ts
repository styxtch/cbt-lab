import { z } from 'zod';
import type { QuestionOption, ScoringType, SourceFormat } from '../../db/types';

export interface ImportRowError {
  rowNumber: number;
  field: string;
  message: string;
}

export interface DraftImportCategory {
  code: string;
  name: string;
  parentCode: string | null;
  parentName: string | null;
  passingGrade: number | null;
  defaultScoringType: ScoringType;
  defaultCorrectScore: number;
  defaultWrongScore: number;
  questionCount: number;
}

export interface DraftImportQuestion {
  rowNumber: number;
  categoryCode: string;
  categoryName: string;
  parentCategoryCode: string | null;
  parentCategoryName: string | null;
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

export interface DraftImportPackage {
  fileName: string;
  sourceFormat: SourceFormat;
  examGroupName: string;
  packageTitle: string;
  description?: string;
  defaultDurationMinutes: number;
  cumulativePassingGrade?: number | null;
  categories: DraftImportCategory[];
  questions: DraftImportQuestion[];
  errors: ImportRowError[];
  totalRowsParsed: number;
}

export const jsonOptionSchema = z
  .object({
    label: z.string().trim().min(1, 'Label opsi wajib diisi'),
    text: z.string().trim().optional().default(''),
    image_url: z.string().trim().optional(),
    imageUrl: z.string().trim().optional(),
    is_correct: z.boolean().optional(),
    isCorrect: z.boolean().optional(),
    score_weight: z.number().finite().optional(),
    scoreWeight: z.number().finite().optional(),
  })
  .refine(
    (opt) => Boolean(opt.text || opt.image_url || opt.imageUrl),
    'Setiap opsi wajib memiliki teks atau gambar (image_url)'
  );

export const jsonQuestionSchema = z.object({
  category_code: z.string().trim().min(1).optional(),
  category: z.string().trim().min(1).optional(),
  sub_category: z.string().trim().optional(),
  topic: z.string().trim().optional(),
  sub_topic: z.string().trim().optional(),
  scoring_type: z.enum(['STANDARD', 'WEIGHTED_OPTION']).optional(),
  scoringType: z.enum(['STANDARD', 'WEIGHTED_OPTION']).optional(),
  correct_score: z.number().finite().optional(),
  correctScore: z.number().finite().optional(),
  wrong_score: z.number().finite().optional(),
  wrongScore: z.number().finite().optional(),
  empty_score: z.number().finite().optional(),
  emptyScore: z.number().finite().optional(),
  question: z.string().trim().min(1).optional(),
  stem: z.string().trim().min(1).optional(),
  image_url: z.string().trim().optional(),
  imageUrl: z.string().trim().optional(),
  options: z.array(jsonOptionSchema).min(2, 'Minimal harus memiliki 2 pilihan jawaban'),
  explanation: z.string().optional(),
});

export const jsonCategoryMetaSchema = z.object({
  code: z.string().trim().min(1),
  name: z.string().trim().min(1).optional(),
  parent_code: z.string().trim().optional(),
  passing_grade: z.number().finite().nullable().optional(),
  passingGrade: z.number().finite().nullable().optional(),
});

export const jsonPackageSchema = z.object({
  exam_group: z.string().trim().min(1).optional(),
  examGroup: z.string().trim().min(1).optional(),
  package_title: z.string().trim().min(1).optional(),
  packageTitle: z.string().trim().min(1).optional(),
  description: z.string().optional(),
  default_duration_minutes: z.number().int().min(1).max(600).optional(),
  defaultDurationMinutes: z.number().int().min(1).max(600).optional(),
  cumulative_passing_grade: z.number().finite().nullable().optional(),
  cumulativePassingGrade: z.number().finite().nullable().optional(),
  categories: z.array(jsonCategoryMetaSchema).optional(),
  questions: z.array(z.unknown()).min(1, 'Daftar soal tidak boleh kosong'),
});

export function buildCategorySummary(
  questions: DraftImportQuestion[],
  passingGradeMap: Map<string, number | null>,
  categoryNameMap: Map<string, string>
): DraftImportCategory[] {
  const map = new Map<string, DraftImportCategory>();

  for (const q of questions) {
    const existing = map.get(q.categoryCode);
    if (existing) {
      existing.questionCount += 1;
    } else {
      map.set(q.categoryCode, {
        code: q.categoryCode,
        name: categoryNameMap.get(q.categoryCode) ?? q.categoryName,
        parentCode: q.parentCategoryCode,
        parentName: q.parentCategoryName,
        passingGrade: passingGradeMap.get(q.categoryCode) ?? null,
        defaultScoringType: q.scoringType,
        defaultCorrectScore: q.correctScore,
        defaultWrongScore: q.wrongScore,
        questionCount: 1,
      });
    }
  }

  return Array.from(map.values());
}

/**
 * Estimasi durasi default selaras regulasi:
 * - CPNS SKD penuh (~90-125 soal, atau TWK+TIU+TKP 110 soal) -> 100 menit
 * - CPNS SKB (70-110 soal) -> 90 menit
 * - UTBK-SNBT penuh (~145-170 soal) -> 195 menit
 * - Tes IQ (30-60 soal) -> 30 menit
 * - Lainnya -> proporsional ~1 menit/soal
 */
export function suggestDefaultDurationMinutes(
  examGroupName: string,
  questionCount: number,
  categoryCodes: string[]
): number {
  const upperGroup = examGroupName.toUpperCase();
  const upperCats = new Set(categoryCodes.map((c) => c.toUpperCase()));
  const hasSkdTrio = upperCats.has('TWK') && upperCats.has('TIU') && upperCats.has('TKP');

  if ((upperGroup.includes('SKD') || hasSkdTrio) && questionCount >= 90 && questionCount <= 125) {
    return 100;
  }
  if (upperGroup.includes('SKB') && questionCount >= 70 && questionCount <= 110) {
    return 90;
  }
  if ((upperGroup.includes('UTBK') || upperGroup.includes('SNBT')) && questionCount >= 145 && questionCount <= 170) {
    return 195;
  }
  if ((/\bIQ\b/.test(upperGroup) || upperGroup.includes('TES IQ')) && questionCount >= 30 && questionCount <= 60) {
    return 30;
  }
  return Math.max(5, Math.min(240, Math.ceil(questionCount * 1.0) || 30));
}
