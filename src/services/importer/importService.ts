import { db, requestPersistentStorage } from '../../db/database';
import type { ExamPackage, PackageCategoryRule, Question } from '../../db/types';
import { categoryRepo } from '../../repositories/categoryRepo';
import { parseCsvQuestions } from './csvParser';
import { parseJsonQuestions } from './jsonParser';
import { attachLocalImageFilesToDraft, IMAGE_EXT_RE } from './localImages';
import type { DraftImportPackage } from './schemas';
import { parseXlsxQuestions } from './xlsxParser';
import { parseZipQuestions } from './zipParser';

export async function previewImportFile(file: File): Promise<DraftImportPackage> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.zip')) {
    const buffer = await file.arrayBuffer();
    return parseZipQuestions(buffer, file.name);
  }

  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    const buffer = await file.arrayBuffer();
    return parseXlsxQuestions(buffer, file.name);
  }

  const text = await file.text();

  if (lower.endsWith('.json')) {
    return parseJsonQuestions(text, file.name);
  }
  if (lower.endsWith('.csv')) {
    return parseCsvQuestions(text, file.name);
  }

  return {
    fileName: file.name,
    sourceFormat: 'JSON',
    examGroupName: 'Latihan Umum',
    packageTitle: file.name,
    defaultDurationMinutes: 30,
    categories: [],
    questions: [],
    errors: [
      {
        rowNumber: 1,
        field: 'file',
        message: 'Ekstensi file tidak didukung. Gunakan file berformat .zip, .xlsx, .csv, atau .json.',
      },
    ],
    totalRowsParsed: 0,
  };
}

/**
 * Mendukung unggah 1 file (.zip/.xlsx/.csv/.json) ATAU banyak file sekaligus
 * (1 file soal + kumpulan file gambar lokal PNG/JPG/WebP/SVG).
 */
export async function previewImportFiles(files: File[]): Promise<DraftImportPackage> {
  if (files.length === 1) {
    return previewImportFile(files[0]);
  }

  const zipFile = files.find((f) => f.name.toLowerCase().endsWith('.zip'));
  if (zipFile) {
    return previewImportFile(zipFile);
  }

  const dataFile =
    files.find((f) => /\.(xlsx|xls)$/i.test(f.name)) ??
    files.find((f) => /\.csv$/i.test(f.name)) ??
    files.find((f) => /\.json$/i.test(f.name));

  if (!dataFile) {
    return previewImportFile(files[0]);
  }

  const draft = await previewImportFile(dataFile);
  const imageFiles = files.filter(
    (f) => f !== dataFile && (IMAGE_EXT_RE.test(f.name) || f.type.startsWith('image/'))
  );

  if (imageFiles.length === 0) {
    return draft;
  }

  const attached = await attachLocalImageFilesToDraft(draft, imageFiles);
  return attached.draft;
}

export interface CommitImportOverrides {
  examGroupName?: string;
  packageTitle?: string;
  description?: string;
  defaultDurationMinutes?: number;
  cumulativePassingGrade?: number | null;
  categoryPassingGrades?: Record<string, number | null>;
}

export async function commitImport(
  draft: DraftImportPackage,
  overrides: CommitImportOverrides = {}
): Promise<{ packageId: string; questionCount: number }> {
  if (draft.questions.length === 0) {
    throw new Error('Tidak ada soal valid yang dapat disimpan.');
  }

  const examGroupName = (overrides.examGroupName ?? draft.examGroupName).trim() || 'Latihan Umum';
  const packageTitle = (overrides.packageTitle ?? draft.packageTitle).trim() || 'Paket Tryout Baru';
  const durationMinutes = Math.max(
    1,
    Math.min(600, Math.round(overrides.defaultDurationMinutes ?? draft.defaultDurationMinutes))
  );

  const packageId = crypto.randomUUID();
  const now = Date.now();

  await db.transaction(
    'rw',
    [db.examGroups, db.categories, db.packages, db.questions],
    async () => {
      const group = await categoryRepo.findOrCreateExamGroup(examGroupName);

      // Pastikan parent categories dibuat terlebih dahulu
      const parentIdByCode = new Map<string, string>();
      for (const cat of draft.categories) {
        if (cat.parentCode) {
          const parent = await categoryRepo.findOrCreateCategory({
            examGroupId: group.id,
            code: cat.parentCode,
            name: cat.parentName ?? cat.parentCode,
            defaultScoringType: cat.defaultScoringType,
            defaultCorrectScore: cat.defaultCorrectScore,
            defaultWrongScore: cat.defaultWrongScore,
            defaultPassingGrade: null,
          });
          parentIdByCode.set(cat.parentCode, parent.id);
        }
      }

      const categoryIdByCode = new Map<string, string>();
      const categoryRules: PackageCategoryRule[] = [];

      for (const cat of draft.categories) {
        const passingGrade =
          overrides.categoryPassingGrades && cat.code in overrides.categoryPassingGrades
            ? overrides.categoryPassingGrades[cat.code]
            : cat.passingGrade;

        const savedCat = await categoryRepo.findOrCreateCategory({
          examGroupId: group.id,
          parentId: cat.parentCode ? parentIdByCode.get(cat.parentCode) ?? null : null,
          code: cat.code,
          name: cat.name,
          defaultScoringType: cat.defaultScoringType,
          defaultCorrectScore: cat.defaultCorrectScore,
          defaultWrongScore: cat.defaultWrongScore,
          defaultPassingGrade: passingGrade,
        });

        categoryIdByCode.set(cat.code, savedCat.id);
        categoryRules.push({
          categoryId: savedCat.id,
          categoryCode: savedCat.code,
          categoryName: savedCat.name,
          passingGrade,
          questionCount: cat.questionCount,
        });
      }

      const pkg: ExamPackage = {
        id: packageId,
        examGroupId: group.id,
        title: packageTitle,
        description:
          overrides.description?.trim() ||
          draft.description ||
          `Diimpor dari ${draft.fileName} (${draft.questions.length} soal).`,
        defaultDurationMinutes: durationMinutes,
        cumulativePassingGrade:
          overrides.cumulativePassingGrade !== undefined
            ? overrides.cumulativePassingGrade
            : draft.cumulativePassingGrade ?? null,
        categoryRules,
        sourceFormat: draft.sourceFormat,
        createdAt: now,
      };

      const questionsToSave: Question[] = draft.questions.map((q, idx) => ({
        id: crypto.randomUUID(),
        packageId,
        categoryId: categoryIdByCode.get(q.categoryCode)!,
        topic: q.topic,
        stem: q.stem,
        imageUrl: q.imageUrl,
        scoringType: q.scoringType,
        correctScore: q.correctScore,
        wrongScore: q.wrongScore,
        emptyScore: q.emptyScore,
        options: q.options,
        explanation: q.explanation,
        createdAt: now + idx,
      }));

      await db.packages.add(pkg);
      await db.questions.bulkAdd(questionsToSave);
    }
  );

  await requestPersistentStorage();
  return { packageId, questionCount: draft.questions.length };
}
