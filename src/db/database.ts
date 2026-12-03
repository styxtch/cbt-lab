import Dexie, { type EntityTable } from 'dexie';
import type {
  ExamGroup,
  Category,
  ExamPackage,
  Question,
  ExamSession,
  SessionAnswer,
} from './types';

export class CbtDatabase extends Dexie {
  examGroups!: EntityTable<ExamGroup, 'id'>;
  categories!: EntityTable<Category, 'id'>;
  packages!: EntityTable<ExamPackage, 'id'>;
  questions!: EntityTable<Question, 'id'>;
  sessions!: EntityTable<ExamSession, 'id'>;
  sessionAnswers!: EntityTable<SessionAnswer, 'id'>;

  constructor(name = 'cbt_simulator_db') {
    super(name);
    this.version(1).stores({
      examGroups: 'id, &slug, name, createdAt',
      categories: 'id, examGroupId, parentId, code, [examGroupId+code]',
      packages: 'id, examGroupId, title, createdAt',
      questions: 'id, packageId, categoryId, scoringType, [packageId+categoryId]',
      sessions: 'id, packageId, examGroupId, status, startedAt, submittedAt',
      sessionAnswers: 'id, sessionId, questionId, categoryId, [sessionId+displayOrder]',
    });
  }
}

export const db = new CbtDatabase();

let persistRequested = false;

export async function requestPersistentStorage(): Promise<boolean> {
  if (persistRequested) return true;
  if (typeof navigator === 'undefined' || !navigator.storage?.persist) {
    return false;
  }
  try {
    const alreadyPersisted = await navigator.storage.persisted?.();
    if (alreadyPersisted) {
      persistRequested = true;
      return true;
    }
    const granted = await navigator.storage.persist();
    persistRequested = granted;
    return granted;
  } catch {
    return false;
  }
}

interface StorageEstimateWithDetails extends StorageEstimate {
  usageDetails?: {
    indexedDB?: number;
    caches?: number;
    serviceWorkerRegistrations?: number;
  };
}

export interface StorageEstimateInfo {
  usage: number;
  quota: number;
  persisted: boolean;
  indexedDbUsage: number | null;
  cacheUsage: number | null;
  cachedFileCount: number;
  counts: {
    packages: number;
    questions: number;
    sessions: number;
  };
}

async function countCachedOfflineFiles(): Promise<{ cacheCount: number; fileCount: number }> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return { cacheCount: 0, fileCount: 0 };
  }
  try {
    const keys = await window.caches.keys();
    if (keys.length === 0) return { cacheCount: 0, fileCount: 0 };
    const counts = await Promise.all(
      keys.map(async (key) => {
        const cache = await window.caches.open(key);
        const entries = await cache.keys();
        return entries.length;
      })
    );
    return {
      cacheCount: keys.length,
      fileCount: counts.reduce((sum, n) => sum + n, 0),
    };
  } catch {
    return { cacheCount: 0, fileCount: 0 };
  }
}

export async function getStorageEstimate(): Promise<StorageEstimateInfo> {
  const [packagesCount, questionsCount, sessionsCount, cacheStats] = await Promise.all([
    db.packages.count().catch(() => 0),
    db.questions.count().catch(() => 0),
    db.sessions.count().catch(() => 0),
    countCachedOfflineFiles(),
  ]);
  const counts = {
    packages: packagesCount,
    questions: questionsCount,
    sessions: sessionsCount,
  };
  const isEmptyDb = packagesCount === 0 && questionsCount === 0 && sessionsCount === 0;
  const isEmptyCache = cacheStats.cacheCount === 0 || cacheStats.fileCount === 0;

  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
    return {
      usage: 0,
      quota: 0,
      persisted: false,
      indexedDbUsage: isEmptyDb ? 0 : null,
      cacheUsage: isEmptyCache ? 0 : null,
      cachedFileCount: cacheStats.fileCount,
      counts,
    };
  }
  try {
    const [estimateRaw, persisted] = await Promise.all([
      navigator.storage.estimate(),
      navigator.storage.persisted?.().catch(() => false) ?? Promise.resolve(false),
    ]);
    const estimate = estimateRaw as StorageEstimateWithDetails;
    const rawTotal = estimate.usage ?? 0;
    const rawIdb = estimate.usageDetails?.indexedDB;
    const rawCaches = estimate.usageDetails?.caches;

    // Chromium membersihkan blok disk LevelDB & Cache Storage secara asinkron di background,
    // sehingga estimate() dapat tertinggal sementara setelah .clear() / caches.delete().
    const effectiveIdb = isEmptyDb ? 0 : rawIdb !== undefined ? rawIdb : null;
    const effectiveCache = isEmptyCache ? 0 : rawCaches !== undefined ? rawCaches : null;

    let effectiveTotal = rawTotal;
    if (isEmptyDb && isEmptyCache) {
      effectiveTotal = 0;
    } else {
      if (isEmptyDb && rawIdb !== undefined) {
        effectiveTotal = Math.max(0, effectiveTotal - rawIdb);
      }
      if (isEmptyCache && rawCaches !== undefined) {
        effectiveTotal = Math.max(0, effectiveTotal - rawCaches);
      }
    }

    return {
      usage: effectiveTotal,
      quota: estimate.quota ?? 0,
      persisted,
      indexedDbUsage: effectiveIdb,
      cacheUsage: effectiveCache,
      cachedFileCount: cacheStats.fileCount,
      counts,
    };
  } catch {
    return {
      usage: 0,
      quota: 0,
      persisted: false,
      indexedDbUsage: isEmptyDb ? 0 : null,
      cacheUsage: isEmptyCache ? 0 : null,
      cachedFileCount: cacheStats.fileCount,
      counts,
    };
  }
}

export async function clearOfflinePwaCache(): Promise<{
  cachesDeleted: number;
  workersUnregistered: number;
}> {
  let cachesDeleted = 0;
  let workersUnregistered = 0;

  if (typeof window !== 'undefined' && 'caches' in window) {
    const keys = await window.caches.keys();
    await Promise.all(
      keys.map(async (key) => {
        const deleted = await window.caches.delete(key);
        if (deleted) cachesDeleted += 1;
      })
    );
  }

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      registrations.map(async (reg) => {
        const unregistered = await reg.unregister();
        if (unregistered) workersUnregistered += 1;
      })
    );
  }

  return { cachesDeleted, workersUnregistered };
}

export async function clearAllDatabaseData(): Promise<void> {
  await db.transaction(
    'rw',
    [db.examGroups, db.categories, db.packages, db.questions, db.sessions, db.sessionAnswers],
    async () => {
      await Promise.all([
        db.sessionAnswers.clear(),
        db.sessions.clear(),
        db.questions.clear(),
        db.packages.clear(),
        db.categories.clear(),
        db.examGroups.clear(),
      ]);
    }
  );
}
