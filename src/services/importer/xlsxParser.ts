import * as XLSX from 'xlsx';
import { parseTabularRows } from './csvParser';
import type { DraftImportPackage } from './schemas';

export function parseXlsxQuestions(buffer: ArrayBuffer, fileName: string): DraftImportPackage {
  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(buffer, { type: 'array' });
  } catch (err) {
    return {
      fileName,
      sourceFormat: 'XLSX',
      examGroupName: 'Latihan Umum',
      packageTitle: fileName.replace(/\.[^.]+$/, '') || 'Paket Import Excel',
      defaultDurationMinutes: 30,
      categories: [],
      questions: [],
      errors: [
        {
          rowNumber: 1,
          field: 'xlsx',
          message: `File Excel tidak dapat dibaca: ${err instanceof Error ? err.message : 'Format rusak'}`,
        },
      ],
      totalRowsParsed: 0,
    };
  }

  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    return {
      fileName,
      sourceFormat: 'XLSX',
      examGroupName: 'Latihan Umum',
      packageTitle: fileName.replace(/\.[^.]+$/, '') || 'Paket Import Excel',
      defaultDurationMinutes: 30,
      categories: [],
      questions: [],
      errors: [{ rowNumber: 1, field: 'xlsx', message: 'Workbook Excel tidak memiliki sheet.' }],
      totalRowsParsed: 0,
    };
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: false,
  });

  const normalizedRows: Record<string, string>[] = rawRows
    .map((rawRow) => {
      const normalized: Record<string, string> = {};
      for (const [key, val] of Object.entries(rawRow)) {
        const cleanKey = key.trim().toLowerCase().replace(/\s+/g, '_');
        normalized[cleanKey] = val === null || val === undefined ? '' : String(val).trim();
      }
      return normalized;
    })
    .filter((row) => Object.values(row).some((v) => v !== ''));

  return parseTabularRows(normalizedRows, fileName, 'XLSX');
}
