import JSZip from 'jszip';
import { processQuestionImageFile } from '../../utils/imageHelper';
import { parseCsvQuestions } from './csvParser';
import { parseJsonQuestions } from './jsonParser';
import {
  collectPendingLocalImages,
  guessImageMimeType,
  IMAGE_EXT_RE,
  normalizePathKey,
  resolveDraftImagesFromLookup,
} from './localImages';
import type { DraftImportPackage } from './schemas';
import { parseXlsxQuestions } from './xlsxParser';

function stripZipExt(fileName: string): string {
  return fileName.replace(/\.zip$/i, '').trim() || 'Paket Import ZIP';
}

function isMacJunk(path: string): boolean {
  return path.startsWith('__MACOSX/') || path.split('/').some((seg) => seg.startsWith('._'));
}

export async function parseZipQuestions(
  buffer: ArrayBuffer | Uint8Array,
  fileName: string
): Promise<DraftImportPackage> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch (err) {
    return {
      fileName,
      sourceFormat: 'ZIP',
      examGroupName: 'Latihan Umum',
      packageTitle: stripZipExt(fileName),
      defaultDurationMinutes: 30,
      categories: [],
      questions: [],
      errors: [
        {
          rowNumber: 1,
          field: 'zip',
          message: `File ZIP tidak dapat dibuka: ${err instanceof Error ? err.message : 'Format rusak'}`,
        },
      ],
      totalRowsParsed: 0,
    };
  }

  const allEntries = Object.values(zip.files).filter((entry) => !entry.dir && !isMacJunk(entry.name));

  // Cari file soal utama (.xlsx / .xls / .csv / .json)
  const dataEntry =
    allEntries.find((e) => /\.(xlsx|xls)$/i.test(e.name)) ??
    allEntries.find((e) => /\.csv$/i.test(e.name)) ??
    allEntries.find((e) => /\.json$/i.test(e.name));

  if (!dataEntry) {
    return {
      fileName,
      sourceFormat: 'ZIP',
      examGroupName: 'Latihan Umum',
      packageTitle: stripZipExt(fileName),
      defaultDurationMinutes: 30,
      categories: [],
      questions: [],
      errors: [
        {
          rowNumber: 1,
          field: 'zip',
          message:
            'Tidak ditemukan file soal (.xlsx, .csv, atau .json) di dalam arsip ZIP. Masukkan 1 file soal beserta folder gambarnya.',
        },
      ],
      totalRowsParsed: 0,
    };
  }

  let draft: DraftImportPackage;
  const innerName = dataEntry.name.split('/').pop() ?? dataEntry.name;
  const lowerInner = innerName.toLowerCase();

  if (lowerInner.endsWith('.xlsx') || lowerInner.endsWith('.xls')) {
    const innerBuffer = await dataEntry.async('arraybuffer');
    draft = parseXlsxQuestions(innerBuffer, innerName);
  } else if (lowerInner.endsWith('.csv')) {
    const text = await dataEntry.async('string');
    draft = parseCsvQuestions(text, innerName);
  } else {
    const text = await dataEntry.async('string');
    draft = parseJsonQuestions(text, innerName);
  }

  // Cocokkan gambar di dalam ZIP terhadap referensi gambar lokal pada soal/opsi
  const pending = collectPendingLocalImages(draft);
  if (pending.length > 0) {
    const wantedKeys = new Set<string>();
    for (const ref of pending) {
      const { fullPath, baseName } = normalizePathKey(ref);
      wantedKeys.add(fullPath);
      wantedKeys.add(baseName);
    }

    const imageEntries = allEntries.filter((e) => IMAGE_EXT_RE.test(e.name));
    const lookup = new Map<string, string>();

    for (const entry of imageEntries) {
      const { fullPath, baseName } = normalizePathKey(entry.name);
      if (!wantedKeys.has(fullPath) && !wantedKeys.has(baseName)) continue;

      try {
        const mime = guessImageMimeType(entry.name);
        const bytes = await entry.async('uint8array');

        let dataUrl: string;
        // Kompres gambar besar (>220 KB) di browser; gunakan base64 langsung untuk gambar kecil & SVG (aman juga di Vitest/Node)
        if (
          typeof document !== 'undefined' &&
          typeof File !== 'undefined' &&
          mime !== 'image/svg+xml' &&
          bytes.byteLength >= 220 * 1024
        ) {
          const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mime });
          const fileObj = new File([blob], baseName, { type: mime });
          dataUrl = await processQuestionImageFile(fileObj);
        } else {
          const base64 = await entry.async('base64');
          dataUrl = `data:${mime};base64,${base64}`;
        }

        lookup.set(fullPath, dataUrl);
        if (!lookup.has(baseName)) {
          lookup.set(baseName, dataUrl);
        }
      } catch {
        // Lewati entri gambar yang rusak
      }
    }

    const resolved = resolveDraftImagesFromLookup(draft, lookup);
    draft = resolved.draft;
  }

  return {
    ...draft,
    fileName,
    sourceFormat: 'ZIP',
  };
}
