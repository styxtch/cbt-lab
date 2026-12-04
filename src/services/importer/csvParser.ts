import Papa from 'papaparse';
import type { QuestionOption, ScoringType, SourceFormat } from '../../db/types';
import { SINGLE_IMAGE_FILENAME_RE } from './localImages';
import {
  buildCategorySummary,
  suggestDefaultDurationMinutes,
  type DraftImportPackage,
  type DraftImportQuestion,
  type ImportRowError,
} from './schemas';

function stripExt(fileName: string, fallback = 'Paket Import'): string {
  return fileName.replace(/\.[^.]+$/, '').trim() || fallback;
}

function parseOptionalNumber(raw: string | undefined): number | undefined {
  if (raw === undefined) return undefined;
  const trimmed = raw.trim();
  if (trimmed === '') return undefined;
  const parsed = Number(trimmed.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

function parseOptionWeights(raw: string): { map: Map<string, number>; error?: string } {
  const map = new Map<string, number>();
  const tokens = raw
    .split(/[|;,]/)
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    return { map, error: 'Kolom option_weights kosong untuk soal WEIGHTED_OPTION' };
  }

  for (const token of tokens) {
    const match = token.match(/^([A-Za-z])\s*[:=]\s*(-?\d+(?:[.,]\d+)?)$/);
    if (!match) {
      return {
        map,
        error: `Format bobot "${token}" tidak valid (gunakan contoh: A:1|B:2|C:3|D:4|E:5)`,
      };
    }
    const label = match[1].toUpperCase();
    const score = Number(match[2].replace(',', '.'));
    map.set(label, score);
  }

  return { map };
}

export function parseTabularRows(
  rows: Record<string, string>[],
  fileName: string,
  sourceFormat: SourceFormat,
  initialErrors: ImportRowError[] = []
): DraftImportPackage {
  const errors: ImportRowError[] = [...initialErrors];
  const questions: DraftImportQuestion[] = [];
  const passingGradeMap = new Map<string, number | null>();
  const categoryNameMap = new Map<string, string>();

  if (rows.length === 0) {
    errors.push({
      rowNumber: 1,
      field: 'file',
      message: `File ${sourceFormat} kosong atau tidak memiliki baris soal.`,
    });
  }

  let detectedExamGroup = '';
  let detectedPackageTitle = '';

  rows.forEach((row, index) => {
    const rowNumber = index + 2; // Baris 1 adalah header
    const examGroupRaw = (row.exam_group || '').trim();
    const packageTitleRaw = (row.package_title || '').trim();
    if (!detectedExamGroup && examGroupRaw) detectedExamGroup = examGroupRaw;
    if (!detectedPackageTitle && packageTitleRaw) detectedPackageTitle = packageTitleRaw;

    const rawCategory = (row.category || row.category_code || '').trim();
    const rawSubCategory = (row.sub_category || '').trim();
    let stem = (row.question || row.stem || '').trim();
    let imageUrl = (row.image_url || row.image || '').trim() || undefined;

    if (!rawCategory) {
      errors.push({ rowNumber, field: 'category', message: 'Kolom category wajib diisi.' });
      return;
    }

    // Deteksi ramah jika pengguna menaruh nama file gambar (misal fig_001_soal.png) langsung di kolom question
    if (!imageUrl && SINGLE_IMAGE_FILENAME_RE.test(stem)) {
      imageUrl = stem;
      stem = 'Perhatikan gambar berikut. Pilih jawaban yang paling tepat.';
    }

    if (!stem && !imageUrl) {
      errors.push({ rowNumber, field: 'question', message: 'Kolom question (teks soal) wajib diisi.' });
      return;
    }

    if (!stem && imageUrl) {
      stem = 'Perhatikan gambar berikut. Pilih jawaban yang paling tepat.';
    }

    const parentCode = rawSubCategory ? rawCategory.toUpperCase() : null;
    const parentName = rawSubCategory ? rawCategory : null;
    const categoryCode = rawSubCategory
      ? `${rawCategory.toUpperCase()}-${rawSubCategory.toUpperCase()}`
      : rawCategory.toUpperCase();
    const categoryName = rawSubCategory ? `${rawCategory} · ${rawSubCategory}` : rawCategory;

    categoryNameMap.set(categoryCode, categoryName);

    const passingGradeParsed = parseOptionalNumber(row.passing_grade);
    if (passingGradeParsed !== undefined) {
      if (Number.isNaN(passingGradeParsed)) {
        errors.push({ rowNumber, field: 'passing_grade', message: 'Nilai passing_grade harus berupa angka.' });
        return;
      }
      passingGradeMap.set(categoryCode, passingGradeParsed);
    }

    const optionKeys = ['a', 'b', 'c', 'd', 'e'] as const;
    const rawOptions: Array<{ label: string; text: string; imageUrl?: string }> = [];
    for (const key of optionKeys) {
      let text = (row[`option_${key}`] || '').trim();
      let optImage =
        (row[`option_${key}_image`] || row[`option_${key}_image_url`] || '').trim() || undefined;

      // Deteksi ramah jika pengguna menaruh nama file gambar (misal fig_001_a.png) langsung di kolom option_a..e
      if (!optImage && SINGLE_IMAGE_FILENAME_RE.test(text)) {
        optImage = text;
        text = '';
      }

      if (text || optImage) {
        rawOptions.push({ label: key.toUpperCase(), text, imageUrl: optImage });
      }
    }

    if (rawOptions.length < 2) {
      errors.push({
        rowNumber,
        field: 'options',
        message:
          'Minimal harus tersedia 2 opsi jawaban (teks di option_a/option_b atau gambar di option_a_image/option_b_image).',
      });
      return;
    }

    const rawScoringType = (row.scoring_type || '').trim().toUpperCase();
    const rawWeights = (row.option_weights || '').trim();
    let scoringType: ScoringType;

    if (rawScoringType === 'WEIGHTED_OPTION' || rawScoringType === 'TKP') {
      scoringType = 'WEIGHTED_OPTION';
    } else if (rawScoringType === 'STANDARD' || rawScoringType === '') {
      scoringType = rawWeights ? 'WEIGHTED_OPTION' : 'STANDARD';
    } else {
      errors.push({
        rowNumber,
        field: 'scoring_type',
        message: `scoring_type "${row.scoring_type}" tidak dikenal (gunakan STANDARD atau WEIGHTED_OPTION).`,
      });
      return;
    }

    const isCpns = (examGroupRaw || detectedExamGroup).toUpperCase().includes('CPNS');
    const correctScoreInput = parseOptionalNumber(row.correct_score);
    const wrongScoreInput = parseOptionalNumber(row.wrong_score);

    if (correctScoreInput !== undefined && Number.isNaN(correctScoreInput)) {
      errors.push({ rowNumber, field: 'correct_score', message: 'correct_score harus berupa angka.' });
      return;
    }
    if (wrongScoreInput !== undefined && Number.isNaN(wrongScoreInput)) {
      errors.push({ rowNumber, field: 'wrong_score', message: 'wrong_score harus berupa angka.' });
      return;
    }

    const correctScore = correctScoreInput ?? (isCpns ? 5 : 1);
    const wrongScore = wrongScoreInput ?? 0;

    let options: QuestionOption[];

    if (scoringType === 'WEIGHTED_OPTION') {
      const { map: weightMap, error: weightError } = parseOptionWeights(rawWeights);
      if (weightError) {
        errors.push({ rowNumber, field: 'option_weights', message: weightError });
        return;
      }

      const missingLabels = rawOptions.filter((opt) => !weightMap.has(opt.label)).map((opt) => opt.label);
      if (missingLabels.length > 0) {
        errors.push({
          rowNumber,
          field: 'option_weights',
          message: `Bobot poin belum diisi untuk opsi: ${missingLabels.join(', ')}.`,
        });
        return;
      }

      options = rawOptions.map((opt) => ({
        label: opt.label,
        text: opt.text,
        ...(opt.imageUrl ? { imageUrl: opt.imageUrl } : {}),
        scoreWeight: weightMap.get(opt.label) ?? 0,
      }));
    } else {
      const correctOption = (row.correct_option || '').trim().toUpperCase();
      if (!correctOption) {
        errors.push({
          rowNumber,
          field: 'correct_option',
          message: 'Kolom correct_option wajib diisi (misal A, B, C, D, atau E) untuk soal STANDARD.',
        });
        return;
      }

      const hasMatch = rawOptions.some((opt) => opt.label === correctOption);
      if (!hasMatch) {
        errors.push({
          rowNumber,
          field: 'correct_option',
          message: `Kunci jawaban "${correctOption}" tidak ditemukan pada opsi yang tersedia (${rawOptions
            .map((o) => o.label)
            .join(', ')}).`,
        });
        return;
      }

      options = rawOptions.map((opt) => ({
        label: opt.label,
        text: opt.text,
        ...(opt.imageUrl ? { imageUrl: opt.imageUrl } : {}),
        isCorrect: opt.label === correctOption,
      }));
    }

    const topic = (row.topic || row.sub_topic || row.materi || '').trim() || undefined;

    questions.push({
      rowNumber,
      categoryCode,
      categoryName,
      parentCategoryCode: parentCode,
      parentCategoryName: parentName,
      topic,
      stem,
      imageUrl,
      scoringType,
      correctScore,
      wrongScore,
      emptyScore: 0,
      options,
      explanation: (row.explanation || '').trim() || undefined,
    });
  });

  const finalGroupName = detectedExamGroup || 'Latihan Umum';
  // Jika paket SKD penuh (~110 soal) tidak mengisi passing_grade di CSV, otomatis terapkan ambang batas resmi 2026
  const hasSkdTrio =
    categoryNameMap.has('TWK') && categoryNameMap.has('TIU') && categoryNameMap.has('TKP');
  if (hasSkdTrio && questions.length >= 90) {
    if (!passingGradeMap.has('TWK')) passingGradeMap.set('TWK', 65);
    if (!passingGradeMap.has('TIU')) passingGradeMap.set('TIU', 80);
    if (!passingGradeMap.has('TKP')) passingGradeMap.set('TKP', 166);
  }

  const categories = buildCategorySummary(questions, passingGradeMap, categoryNameMap);
  const suggestedDuration = suggestDefaultDurationMinutes(
    finalGroupName,
    questions.length,
    categories.map((c) => c.code)
  );

  return {
    fileName,
    sourceFormat,
    examGroupName: finalGroupName,
    packageTitle: detectedPackageTitle || stripExt(fileName, `Paket Import ${sourceFormat}`),
    defaultDurationMinutes: suggestedDuration,
    cumulativePassingGrade: null,
    categories,
    questions,
    errors,
    totalRowsParsed: rows.length,
  };
}

export function parseCsvQuestions(csvText: string, fileName: string): DraftImportPackage {
  const cleaned = csvText.replace(/^\uFEFF/, '');
  const parsed = Papa.parse<Record<string, string>>(cleaned, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim().toLowerCase().replace(/\s+/g, '_'),
  });

  const preErrors: ImportRowError[] = (parsed.errors ?? []).map((err) => ({
    rowNumber: (err.row ?? 0) + 2,
    field: 'csv',
    message: err.message || 'Gagal mem-parsing baris CSV',
  }));

  return parseTabularRows(parsed.data ?? [], fileName, 'CSV', preErrors);
}
