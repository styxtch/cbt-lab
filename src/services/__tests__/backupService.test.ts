import { beforeEach, describe, expect, it } from 'vitest';
import { clearAllDatabaseData, db } from '../../db/database';
import { seedDemoPackages } from '../../db/demoSeed';
import {
  buildBackupPayload,
  parseBackupText,
  restoreBackupPayload,
} from '../backupService';
import { createExamSession, submitExamSession } from '../examEngine';

describe('backupService', () => {
  beforeEach(async () => {
    await clearAllDatabaseData();
  });

  it('exports and restores full data accurately in REPLACE and MERGE modes', async () => {
    await seedDemoPackages();
    const firstPkg = (await db.packages.toArray())[0];
    const session = await createExamSession({
      mode: 'PACKAGE',
      packageId: firstPkg.id,
      shuffleQuestions: false,
      shuffleOptions: false,
    });
    await submitExamSession(session.id);

    const payload = await buildBackupPayload();
    const serialized = JSON.stringify(payload);
    const parsed = parseBackupText(serialized);

    expect(parsed.data.packages).toHaveLength(4);
    expect(parsed.data.sessions).toHaveLength(1);

    // Kosongkan DB lalu restore REPLACE
    await clearAllDatabaseData();
    expect(await db.packages.count()).toBe(0);

    const replaced = await restoreBackupPayload(parsed, 'REPLACE');
    expect(replaced.packages).toBe(4);
    expect(await db.packages.count()).toBe(4);
    expect(await db.sessions.count()).toBe(1);

    // Restore MERGE berulang tidak membuat duplikasi atau error unique slug
    const merged = await restoreBackupPayload(parsed, 'MERGE');
    expect(merged.packages).toBe(4);
    expect(await db.packages.count()).toBe(4);
  });

  it('rejects malformed backup JSON', () => {
    expect(() => parseBackupText('not json')).toThrow();
    expect(() => parseBackupText(JSON.stringify({ schemaVersion: 99 }))).toThrow();
  });
});
