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

export interface StorageEstimateInfo {
  usage: number;
  quota: number;
  persisted: boolean;
}

export async function getStorageEstimate(): Promise<StorageEstimateInfo> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
    return { usage: 0, quota: 0, persisted: false };
  }
  try {
    const [estimate, persisted] = await Promise.all([
      navigator.storage.estimate(),
      navigator.storage.persisted?.().catch(() => false) ?? Promise.resolve(false),
    ]);
    return {
      usage: estimate.usage ?? 0,
      quota: estimate.quota ?? 0,
      persisted,
    };
  } catch {
    return { usage: 0, quota: 0, persisted: false };
  }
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
