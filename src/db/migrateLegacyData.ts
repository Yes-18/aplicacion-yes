import { db as legacyDb } from '../db';
import { db } from './database';

const migrationKey = 'yes_legacy_db_migrated_v1';

export async function migrateLegacyData(): Promise<void> {
  if (localStorage.getItem(migrationKey) === 'true') return;

  await legacyDb.open();
  const [habitLogs, moodLogs, financeLogs, privateNotes] = await Promise.all([
    legacyDb.habitLogs.toArray(),
    legacyDb.moodLogs.toArray(),
    legacyDb.financeLogs.toArray(),
    legacyDb.privateNotes.toArray(),
  ]);

  await db.transaction('rw', db.habitLogs, db.moodLogs, db.financeLogs, db.privateNotes, async () => {
    await db.habitLogs.bulkPut(habitLogs);
    await db.moodLogs.bulkPut(moodLogs);
    await db.financeLogs.bulkPut(financeLogs);
    await db.privateNotes.bulkPut(privateNotes);
  });

  localStorage.setItem(migrationKey, 'true');
}