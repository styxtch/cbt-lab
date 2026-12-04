import { processQuestionImageFile } from '../../utils/imageHelper';
import type { DraftImportPackage } from './schemas';

export const IMAGE_EXT_RE = /\.(png|jpe?g|webp|svg|gif)$/i;
export const SINGLE_IMAGE_FILENAME_RE = /^[^\s"']+\.(png|jpe?g|webp|svg|gif)$/i;

export function isResolvedImageUrl(val?: string | null): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  return /^(https?:|data:|blob:)/i.test(trimmed);
}

export function isLocalImageRef(val?: string | null): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed || isResolvedImageUrl(trimmed)) return false;
  return IMAGE_EXT_RE.test(trimmed);
}

export function normalizePathKey(rawPath: string): { fullPath: string; baseName: string } {
  const cleaned = rawPath
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\.?\//, '')
    .toLowerCase();
  const segments = cleaned.split('/').filter(Boolean);
  const baseName = segments[segments.length - 1] ?? cleaned;
  return { fullPath: cleaned, baseName };
}

export function guessImageMimeType(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.gif')) return 'image/gif';
  return 'image/png';
}

/**
 * Mengumpulkan semua nama file gambar lokal yang belum terselesaikan menjadi Data URL / HTTP URL.
 */
export function collectPendingLocalImages(draft: DraftImportPackage): string[] {
  const seen = new Map<string, string>(); // lowerKey -> displayName
  const addIfPending = (val?: string) => {
    if (!isLocalImageRef(val)) return;
    const trimmed = val!.trim();
    const { fullPath } = normalizePathKey(trimmed);
    if (!seen.has(fullPath)) {
      seen.set(fullPath, trimmed);
    }
  };

  for (const q of draft.questions) {
    addIfPending(q.imageUrl);
    for (const opt of q.options) {
      addIfPending(opt.imageUrl);
    }
  }

  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, 'id'));
}

/**
 * Mengganti referensi gambar lokal di DraftImportPackage menggunakan map hasil lookup (path / basename -> Data URL).
 */
export function resolveDraftImagesFromLookup(
  draft: DraftImportPackage,
  lookup: Map<string, string>
): { draft: DraftImportPackage; resolvedCount: number; remaining: string[] } {
  const resolvedRefs = new Set<string>();

  const resolveOne = (val?: string): string | undefined => {
    if (!val || !isLocalImageRef(val)) return val;
    const { fullPath, baseName } = normalizePathKey(val);
    const hit = lookup.get(fullPath) ?? lookup.get(baseName);
    if (hit) {
      resolvedRefs.add(fullPath);
      return hit;
    }
    return val;
  };

  const nextQuestions = draft.questions.map((q) => ({
    ...q,
    imageUrl: resolveOne(q.imageUrl),
    options: q.options.map((opt) => ({
      ...opt,
      imageUrl: resolveOne(opt.imageUrl),
    })),
  }));

  const nextDraft: DraftImportPackage = {
    ...draft,
    questions: nextQuestions,
  };

  return {
    draft: nextDraft,
    resolvedCount: resolvedRefs.size,
    remaining: collectPendingLocalImages(nextDraft),
  };
}

/**
 * Mencocokkan File gambar dari folder/file picker pengguna ke referensi gambar lokal di DraftImportPackage.
 */
export async function attachLocalImageFilesToDraft(
  draft: DraftImportPackage,
  files: File[]
): Promise<{ draft: DraftImportPackage; resolvedCount: number; remaining: string[] }> {
  const pending = collectPendingLocalImages(draft);
  if (pending.length === 0 || files.length === 0) {
    return { draft, resolvedCount: 0, remaining: pending };
  }

  const wantedKeys = new Set<string>();
  for (const ref of pending) {
    const { fullPath, baseName } = normalizePathKey(ref);
    wantedKeys.add(fullPath);
    wantedKeys.add(baseName);
  }

  const lookup = new Map<string, string>();
  for (const file of files) {
    const relPath = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
    if (!IMAGE_EXT_RE.test(file.name) && !file.type.startsWith('image/')) continue;

    const { fullPath, baseName } = normalizePathKey(relPath);
    // Hanya konversi file gambar yang benar-benar direferensikan oleh soal agar cepat
    if (!wantedKeys.has(fullPath) && !wantedKeys.has(baseName)) continue;

    try {
      const typedFile =
        file.type && file.type.startsWith('image/')
          ? file
          : new File([file], file.name, { type: guessImageMimeType(file.name) });
      const dataUrl = await processQuestionImageFile(typedFile);
      lookup.set(fullPath, dataUrl);
      if (!lookup.has(baseName)) {
        lookup.set(baseName, dataUrl);
      }
    } catch {
      // Lewati file gambar yang rusak/tidak valid tanpa menggagalkan gambar lainnya
    }
  }

  return resolveDraftImagesFromLookup(draft, lookup);
}
