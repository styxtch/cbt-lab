import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearAllDatabaseData, db } from '../../../db/database';
import { parseCsvQuestions } from '../csvParser';
import { commitImport } from '../importService';
import { parseJsonQuestions } from '../jsonParser';
import { collectPendingLocalImages, resolveDraftImagesFromLookup } from '../localImages';
import { suggestDefaultDurationMinutes } from '../schemas';
import {
  buildSampleXlsxWorkbook,
  buildSampleZipArchive,
  SAMPLE_CSV_TEMPLATE,
  SAMPLE_JSON_TEMPLATE,
} from '../templates';
import { parseXlsxQuestions } from '../xlsxParser';
import { parseZipQuestions } from '../zipParser';

describe('importer (CSV & JSON)', () => {
  beforeEach(async () => {
    await clearAllDatabaseData();
  });

  it('parses the sample CSV template including CPNS SKD/SKB, UTBK-SNBT, Tes IQ, and TKP weights', () => {
    const draft = parseCsvQuestions(SAMPLE_CSV_TEMPLATE, 'template-soal-cbt.csv');
    expect(draft.errors).toHaveLength(0);
    expect(draft.questions).toHaveLength(6);

    const tkp = draft.questions.find((q) => q.categoryCode === 'TKP');
    expect(tkp?.scoringType).toBe('WEIGHTED_OPTION');
    expect(tkp?.options.find((o) => o.label === 'E')?.scoreWeight).toBe(5);

    const skb = draft.questions.find((q) => q.categoryCode === 'SKB-TI');
    expect(skb?.correctScore).toBe(5);
    expect(skb?.wrongScore).toBe(0);

    const utbkPk = draft.questions.find((q) => q.categoryCode === 'PK');
    expect(utbkPk?.correctScore).toBe(1);
    expect(utbkPk?.wrongScore).toBe(0);

    const iqFig = draft.questions.find((q) => q.categoryCode === 'IQ-FIG');
    expect(iqFig?.topic).toBe('Serial Gambar');
    expect(iqFig?.imageUrl).toContain('data:image/svg+xml');
    expect(iqFig?.options.find((o) => o.label === 'A')?.imageUrl).toContain('data:image/svg+xml');
  });

  it('parses the sample JSON template (with question & option images) and commits atomically to IndexedDB', async () => {
    const draft = parseJsonQuestions(JSON.stringify(SAMPLE_JSON_TEMPLATE), 'cpns.json');
    expect(draft.errors).toHaveLength(0);
    expect(draft.questions).toHaveLength(3);
    expect(draft.categories.find((c) => c.code === 'TWK')?.passingGrade).toBe(65);
    const tiuFig = draft.questions.find((q) => q.categoryCode === 'TIU');
    expect(tiuFig?.imageUrl).toContain('data:image/svg+xml');
    expect(tiuFig?.options.every((o) => Boolean(o.imageUrl))).toBe(true);

    const res = await commitImport(draft);
    expect(res.questionCount).toBe(3);

    const savedPkg = await db.packages.get(res.packageId);
    const savedQs = await db.questions.where('packageId').equals(res.packageId).toArray();
    expect(savedPkg?.title).toContain('Template Tryout CBT');
    expect(savedQs).toHaveLength(3);
  });

  it('accepts image-only options (empty option text) in both CSV and JSON', () => {
    const imgOnlyCsv = `exam_group,category,scoring_type,question,option_a,option_b,option_a_image,option_b_image,correct_option
Tes IQ,IQ-FIG,STANDARD,"Pilih bentuk segitiga:",,,https://example.com/a.png,https://example.com/b.png,A`;
    const csvDraft = parseCsvQuestions(imgOnlyCsv, 'img-only.csv');
    expect(csvDraft.errors).toHaveLength(0);
    expect(csvDraft.questions).toHaveLength(1);
    expect(csvDraft.questions[0].options[0].text).toBe('');
    expect(csvDraft.questions[0].options[0].imageUrl).toBe('https://example.com/a.png');

    const imgOnlyJson = JSON.stringify({
      exam_group: 'Tes IQ',
      questions: [
        {
          category_code: 'IQ-FIG',
          question: 'Pilih pola yang sesuai:',
          options: [
            { label: 'A', image_url: 'https://example.com/a.png', is_correct: true },
            { label: 'B', image_url: 'https://example.com/b.png', is_correct: false },
          ],
        },
      ],
    });
    const jsonDraft = parseJsonQuestions(imgOnlyJson, 'img-only.json');
    expect(jsonDraft.errors).toHaveLength(0);
    expect(jsonDraft.questions[0].options[0].imageUrl).toBe('https://example.com/a.png');
  });

  it('reports exact row errors for invalid CSV rows without crashing', () => {
    const badCsv = `exam_group,category,scoring_type,question,option_a,option_b,correct_option,option_weights
CPNS,TIU,STANDARD,"Soal tanpa kunci",Satu,Dua,,
CPNS,TKP,WEIGHTED_OPTION,"Soal bobot salah",Satu,Dua,,A:1|B:invalid
CPNS,TWK,STANDARD,"Soal valid",Benar,Salah,A,`;

    const draft = parseCsvQuestions(badCsv, 'broken.csv');
    expect(draft.questions).toHaveLength(1);
    expect(draft.errors).toHaveLength(2);
    expect(draft.errors[0].rowNumber).toBe(2);
    expect(draft.errors[0].field).toBe('correct_option');
    expect(draft.errors[1].rowNumber).toBe(3);
    expect(draft.errors[1].field).toBe('option_weights');
  });

  it('rejects STANDARD JSON questions with zero or multiple correct options', () => {
    const badJson = JSON.stringify({
      exam_group: 'CPNS',
      questions: [
        {
          category_code: 'TIU',
          question: 'Tanpa jawaban benar',
          options: [
            { label: 'A', text: '1', is_correct: false },
            { label: 'B', text: '2', is_correct: false },
          ],
        },
        {
          category_code: 'TIU',
          question: 'Dua jawaban benar',
          options: [
            { label: 'A', text: '1', is_correct: true },
            { label: 'B', text: '2', is_correct: true },
          ],
        },
      ],
    });

    const draft = parseJsonQuestions(badJson, 'invalid.json');
    expect(draft.questions).toHaveLength(0);
    expect(draft.errors).toHaveLength(2);
  });

  it('parses an Excel (.xlsx) workbook accurately including TKP weights, SKB, UTBK-SNBT & Tes IQ', async () => {
    const wb = buildSampleXlsxWorkbook();
    const rawBuffer = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;

    const draft = parseXlsxQuestions(rawBuffer, 'bank-soal.xlsx');
    expect(draft.sourceFormat).toBe('XLSX');
    expect(draft.errors).toHaveLength(0);
    expect(draft.questions).toHaveLength(6);

    const tkp = draft.questions.find((q) => q.categoryCode === 'TKP');
    expect(tkp?.scoringType).toBe('WEIGHTED_OPTION');
    expect(tkp?.options.find((o) => o.label === 'E')?.scoreWeight).toBe(5);

    const skbTi = draft.questions.find((q) => q.categoryCode === 'SKB-TI');
    expect(skbTi?.correctScore).toBe(5);
    expect(skbTi?.topic).toBe('Keamanan Informasi & OWASP');

    const iqFig = draft.questions.find((q) => q.categoryCode === 'IQ-FIG');
    expect(iqFig?.imageUrl).toContain('data:image/svg+xml');
    expect(iqFig?.options.find((o) => o.label === 'A')?.imageUrl).toContain('data:image/svg+xml');
    expect(wb.SheetNames).toEqual(['BankSoal', 'Panduan']);

    const committed = await commitImport(draft);
    expect(committed.questionCount).toBe(6);
    expect((await db.packages.get(committed.packageId))?.sourceFormat).toBe('XLSX');
    expect(draft.questions.find((q) => q.categoryCode === 'TWK')?.topic).toBe(
      'Empat Konsensus Kebangsaan'
    );
  });

  it('suggests official durations for SKD (100m), SKB (90m), UTBK-SNBT (195m), and Tes IQ (30m)', () => {
    expect(suggestDefaultDurationMinutes('CPNS SKD', 110, ['TWK', 'TIU', 'TKP'])).toBe(100);
    expect(suggestDefaultDurationMinutes('CPNS SKB', 80, ['SKB-TI'])).toBe(90);
    expect(suggestDefaultDurationMinutes('CPNS SKB', 100, ['SKB-ASN'])).toBe(90);
    expect(suggestDefaultDurationMinutes('UTBK-SNBT', 155, ['PU', 'PPU', 'PBM', 'PK', 'LBI', 'LBE', 'PM'])).toBe(195);
    expect(suggestDefaultDurationMinutes('Tes IQ', 40, ['IQ-LOG', 'IQ-NUM', 'IQ-FIG'])).toBe(30);
  });

  it('auto-detects bare image filenames in CSV & resolves all local images inside a ZIP archive', async () => {
    const bareCsv = `exam_group,category,scoring_type,question,option_a,option_b,correct_option
Tes IQ,IQ-FIG,STANDARD,fig_001_soal.png,fig_001_a.png,fig_001_b.png,A`;

    const csvDraft = parseCsvQuestions(bareCsv, 'iq.csv');
    expect(csvDraft.errors).toHaveLength(0);
    expect(csvDraft.questions[0].imageUrl).toBe('fig_001_soal.png');
    expect(csvDraft.questions[0].options[0].imageUrl).toBe('fig_001_a.png');
    expect(collectPendingLocalImages(csvDraft)).toEqual([
      'fig_001_a.png',
      'fig_001_b.png',
      'fig_001_soal.png',
    ]);

    // Resolve via lookup map
    const lookup = new Map<string, string>([
      ['fig_001_soal.png', 'data:image/png;base64,AAA'],
      ['fig_001_a.png', 'data:image/png;base64,BBB'],
      ['fig_001_b.png', 'data:image/png;base64,CCC'],
    ]);
    const resolved = resolveDraftImagesFromLookup(csvDraft, lookup);
    expect(resolved.resolvedCount).toBe(3);
    expect(resolved.remaining).toHaveLength(0);

    // Resolve directly from a real ZIP archive containing CSV + gambar/*.png
    const zip = new JSZip();
    zip.file('iq.csv', bareCsv);
    const pngTiny = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    zip.file('gambar/fig_001_soal.png', pngTiny);
    zip.file('gambar/fig_001_a.png', pngTiny);
    zip.file('gambar/fig_001_b.png', pngTiny);
    const zipArr = await zip.generateAsync({ type: 'uint8array' });

    const zipDraft = await parseZipQuestions(zipArr, 'paket-iq.zip');
    expect(zipDraft.sourceFormat).toBe('ZIP');
    expect(zipDraft.errors).toHaveLength(0);
    expect(collectPendingLocalImages(zipDraft)).toHaveLength(0);
    expect(zipDraft.questions[0].imageUrl).toContain('data:image/png;base64,');
    expect(zipDraft.questions[0].options[0].imageUrl).toContain('data:image/png;base64,');
  });

  it('builds a valid downloadable ZIP + PNG template that imports cleanly with zero unresolved images', async () => {
    const zipBytes = await buildSampleZipArchive();
    const archive = await JSZip.loadAsync(zipBytes);

    expect(archive.file('soal.csv')).not.toBeNull();
    expect(archive.file('README-PANDUAN.txt')).not.toBeNull();
    expect(archive.file('images/soal_figural_01.png')).not.toBeNull();
    expect(archive.file('images/opsi_01_a.png')).not.toBeNull();
    expect(archive.file('images/opsi_01_d.png')).not.toBeNull();

    const zipDraft = await parseZipQuestions(zipBytes, 'template-soal-gambar-cbt.zip');
    expect(zipDraft.sourceFormat).toBe('ZIP');
    expect(zipDraft.errors).toHaveLength(0);
    expect(zipDraft.questions).toHaveLength(6);
    expect(collectPendingLocalImages(zipDraft)).toHaveLength(0);

    const figural = zipDraft.questions.find((q) => q.topic === 'Figural - Serial');
    expect(figural?.imageUrl).toContain('data:image/png;base64,');
    expect(figural?.options.find((o) => o.label === 'A')?.imageUrl).toContain('data:image/png;base64,');
    expect(figural?.options.find((o) => o.label === 'D')?.imageUrl).toContain('data:image/png;base64,');
  });
});
