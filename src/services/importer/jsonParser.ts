import type { QuestionOption, ScoringType } from '../../db/types';
import {
  buildCategorySummary,
  jsonPackageSchema,
  jsonQuestionSchema,
  suggestDefaultDurationMinutes,
  type DraftImportPackage,
  type DraftImportQuestion,
  type ImportRowError,
} from './schemas';

function stripExt(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '').trim() || 'Paket Import JSON';
}

export function parseJsonQuestions(jsonText: string, fileName: string): DraftImportPackage {
  const errors: ImportRowError[] = [];
  const questions: DraftImportQuestion[] = [];
  const passingGradeMap = new Map<string, number | null>();
  const categoryNameMap = new Map<string, string>();
  const categoryParentMap = new Map<string, string>();

  let rawData: unknown;
  try {
    rawData = JSON.parse(jsonText.replace(/^\uFEFF/, ''));
  } catch (err) {
    return {
      fileName,
      sourceFormat: 'JSON',
      examGroupName: 'Latihan Umum',
      packageTitle: stripExt(fileName),
      defaultDurationMinutes: 30,
      categories: [],
      questions: [],
      errors: [
        {
          rowNumber: 1,
          field: 'json',
          message: `Format JSON tidak valid: ${err instanceof Error ? err.message : 'Syntax error'}`,
        },
      ],
      totalRowsParsed: 0,
    };
  }

  // Mendukung format objek paket lengkap maupun array soal langsung
  const normalizedContainer = Array.isArray(rawData)
    ? { questions: rawData }
    : rawData;

  const pkgCheck = jsonPackageSchema.safeParse(normalizedContainer);
  if (!pkgCheck.success) {
    return {
      fileName,
      sourceFormat: 'JSON',
      examGroupName: 'Latihan Umum',
      packageTitle: stripExt(fileName),
      defaultDurationMinutes: 30,
      categories: [],
      questions: [],
      errors: pkgCheck.error.issues.map((issue) => ({
        rowNumber: 1,
        field: issue.path.join('.') || 'root',
        message: issue.message,
      })),
      totalRowsParsed: 0,
    };
  }

  const pkg = pkgCheck.data;
  const examGroupName = pkg.exam_group || pkg.examGroup || 'Latihan Umum';
  const packageTitle = pkg.package_title || pkg.packageTitle || stripExt(fileName);
  const isCpns = examGroupName.toUpperCase().includes('CPNS');

  for (const cat of pkg.categories ?? []) {
    const code = cat.code.trim().toUpperCase();
    if (cat.name) categoryNameMap.set(code, cat.name.trim());
    const pg = cat.passing_grade ?? cat.passingGrade;
    if (pg !== undefined) passingGradeMap.set(code, pg);
    if (cat.parent_code) categoryParentMap.set(code, cat.parent_code.trim().toUpperCase());
  }

  pkg.questions.forEach((rawQuestion, idx) => {
    const rowNumber = idx + 1;
    const parsedQ = jsonQuestionSchema.safeParse(rawQuestion);
    if (!parsedQ.success) {
      for (const issue of parsedQ.error.issues) {
        errors.push({
          rowNumber,
          field: issue.path.join('.') || 'question',
          message: issue.message,
        });
      }
      return;
    }

    const q = parsedQ.data;
    const stem = (q.question || q.stem || '').trim();
    if (!stem) {
      errors.push({ rowNumber, field: 'question', message: 'Teks soal (question/stem) wajib diisi.' });
      return;
    }

    const rawCat = (q.category_code || q.category || '').trim();
    if (!rawCat) {
      errors.push({
        rowNumber,
        field: 'category_code',
        message: 'Field category_code atau category wajib diisi.',
      });
      return;
    }

    const rawSub = (q.sub_category || '').trim();
    const categoryCode = rawSub
      ? `${rawCat.toUpperCase()}-${rawSub.toUpperCase()}`
      : rawCat.toUpperCase();
    const parentCategoryCode = rawSub ? rawCat.toUpperCase() : categoryParentMap.get(categoryCode) ?? null;
    const parentCategoryName = rawSub ? rawCat : parentCategoryCode;
    const categoryName =
      categoryNameMap.get(categoryCode) ?? (rawSub ? `${rawCat} · ${rawSub}` : rawCat);

    // Cek duplikasi label opsi
    const labelSet = new Set<string>();
    const normalizedOptions = q.options.map((opt) => ({
      label: opt.label.trim().toUpperCase(),
      text: (opt.text ?? '').trim(),
      imageUrl: (opt.image_url || opt.imageUrl || '').trim() || undefined,
      isCorrect: opt.is_correct ?? opt.isCorrect,
      scoreWeight: opt.score_weight ?? opt.scoreWeight,
    }));

    for (const opt of normalizedOptions) {
      if (labelSet.has(opt.label)) {
        errors.push({
          rowNumber,
          field: 'options',
          message: `Label opsi "${opt.label}" terduplikasi.`,
        });
        return;
      }
      labelSet.add(opt.label);
    }

    const hasWeights = normalizedOptions.some((o) => o.scoreWeight !== undefined);
    const scoringType: ScoringType =
      q.scoring_type || q.scoringType || (hasWeights ? 'WEIGHTED_OPTION' : 'STANDARD');

    let finalOptions: QuestionOption[];
    if (scoringType === 'WEIGHTED_OPTION') {
      const missingWeight = normalizedOptions.filter((o) => o.scoreWeight === undefined);
      if (missingWeight.length > 0) {
        errors.push({
          rowNumber,
          field: 'options',
          message: `Soal WEIGHTED_OPTION wajib mengisi score_weight untuk semua opsi (kurang pada: ${missingWeight
            .map((m) => m.label)
            .join(', ')}).`,
        });
        return;
      }
      finalOptions = normalizedOptions.map((o) => ({
        label: o.label,
        text: o.text,
        ...(o.imageUrl ? { imageUrl: o.imageUrl } : {}),
        scoreWeight: o.scoreWeight ?? 0,
      }));
    } else {
      const correctCount = normalizedOptions.filter((o) => o.isCorrect === true).length;
      if (correctCount !== 1) {
        errors.push({
          rowNumber,
          field: 'options',
          message:
            correctCount === 0
              ? 'Soal STANDARD wajib memiliki 1 opsi dengan is_correct: true.'
              : `Soal STANDARD hanya boleh memiliki 1 opsi benar (ditemukan ${correctCount}).`,
        });
        return;
      }
      finalOptions = normalizedOptions.map((o) => ({
        label: o.label,
        text: o.text,
        ...(o.imageUrl ? { imageUrl: o.imageUrl } : {}),
        isCorrect: Boolean(o.isCorrect),
      }));
    }

    questions.push({
      rowNumber,
      categoryCode,
      categoryName,
      parentCategoryCode,
      parentCategoryName,
      topic: (q.topic || q.sub_topic || '').trim() || undefined,
      stem,
      imageUrl: (q.image_url || q.imageUrl || '').trim() || undefined,
      scoringType,
      correctScore: q.correct_score ?? q.correctScore ?? (isCpns ? 5 : 1),
      wrongScore: q.wrong_score ?? q.wrongScore ?? 0,
      emptyScore: q.empty_score ?? q.emptyScore ?? 0,
      options: finalOptions,
      explanation: q.explanation?.trim() || undefined,
    });
  });

  const categories = buildCategorySummary(questions, passingGradeMap, categoryNameMap);
  const suggestedDuration =
    pkg.default_duration_minutes ??
    pkg.defaultDurationMinutes ??
    suggestDefaultDurationMinutes(
      examGroupName,
      questions.length,
      categories.map((c) => c.code)
    );

  return {
    fileName,
    sourceFormat: 'JSON',
    examGroupName,
    packageTitle,
    description: pkg.description?.trim() || undefined,
    defaultDurationMinutes: suggestedDuration,
    cumulativePassingGrade: pkg.cumulative_passing_grade ?? pkg.cumulativePassingGrade ?? null,
    categories,
    questions,
    errors,
    totalRowsParsed: pkg.questions.length,
  };
}
