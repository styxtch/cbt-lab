import { z } from 'zod';
import { db, requestPersistentStorage } from '../db/database';
import type {
  Category,
  ExamGroup,
  ExamPackage,
  ExamSession,
  Question,
  SessionAnswer,
} from '../db/types';

export interface CbtBackupPayload {
  schemaVersion: 1;
  appName: 'cbt-simulator-pwa';
  exportedAt: number;
  data: {
    examGroups: ExamGroup[];
    categories: Category[];
    packages: ExamPackage[];
    questions: Question[];
    sessions: ExamSession[];
    sessionAnswers: SessionAnswer[];
  };
}

const backupEnvelopeSchema = z.object({
  schemaVersion: z.literal(1),
  appName: z.literal('cbt-simulator-pwa'),
  exportedAt: z.number(),
  data: z.object({
    examGroups: z.array(z.any()),
    categories: z.array(z.any()),
    packages: z.array(z.any()),
    questions: z.array(z.any()),
    sessions: z.array(z.any()),
    sessionAnswers: z.array(z.any()),
  }),
});

export async function buildBackupPayload(): Promise<CbtBackupPayload> {
  const [examGroups, categories, packages, questions, sessions, sessionAnswers] = await Promise.all([
    db.examGroups.toArray(),
    db.categories.toArray(),
    db.packages.toArray(),
    db.questions.toArray(),
    db.sessions.toArray(),
    db.sessionAnswers.toArray(),
  ]);

  return {
    schemaVersion: 1,
    appName: 'cbt-simulator-pwa',
    exportedAt: Date.now(),
    data: {
      examGroups,
      categories,
      packages,
      questions,
      sessions,
      sessionAnswers,
    },
  };
}

export async function downloadFullBackup(): Promise<{ fileName: string; stats: { packages: number; questions: number; sessions: number } }> {
  const payload = await buildBackupPayload();
  const datePart = new Date(payload.exportedAt).toISOString().slice(0, 10);
  const fileName = `cbt-lab-backup-${datePart}.json`;

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return {
    fileName,
    stats: {
      packages: payload.data.packages.length,
      questions: payload.data.questions.length,
      sessions: payload.data.sessions.length,
    },
  };
}

export function parseBackupText(rawText: string): CbtBackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('File backup bukan JSON yang valid.');
  }

  const result = backupEnvelopeSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error('Struktur file backup tidak sesuai dengan format CBT Lab (schemaVersion 1).');
  }

  return result.data as CbtBackupPayload;
}

export async function restoreBackupPayload(
  payload: CbtBackupPayload,
  mode: 'MERGE' | 'REPLACE'
): Promise<{ packages: number; questions: number; sessions: number }> {
  await db.transaction(
    'rw',
    [db.examGroups, db.categories, db.packages, db.questions, db.sessions, db.sessionAnswers],
    async () => {
      if (mode === 'REPLACE') {
        await Promise.all([
          db.sessionAnswers.clear(),
          db.sessions.clear(),
          db.questions.clear(),
          db.packages.clear(),
          db.categories.clear(),
          db.examGroups.clear(),
        ]);
      }

      const { examGroups, categories, packages, questions, sessions, sessionAnswers } = payload.data;

      if (mode === 'MERGE') {
        // Hindari konflik unique slug pada examGroups saat merge
        for (const group of examGroups) {
          const existingBySlug = await db.examGroups.where('slug').equals(group.slug).first();
          if (!existingBySlug) {
            await db.examGroups.put(group);
          } else if (existingBySlug.id === group.id) {
            await db.examGroups.put(group);
          }
        }
      } else if (examGroups.length > 0) {
        await db.examGroups.bulkPut(examGroups);
      }

      if (categories.length > 0) await db.categories.bulkPut(categories);
      if (packages.length > 0) await db.packages.bulkPut(packages);
      if (questions.length > 0) await db.questions.bulkPut(questions);
      if (sessions.length > 0) await db.sessions.bulkPut(sessions);
      if (sessionAnswers.length > 0) await db.sessionAnswers.bulkPut(sessionAnswers);
    }
  );

  await requestPersistentStorage();
  return {
    packages: payload.data.packages.length,
    questions: payload.data.questions.length,
    sessions: payload.data.sessions.length,
  };
}
