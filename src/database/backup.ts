import { db, DB_SCHEMA_VERSION } from './db';
import { seedDatabase } from './seed';

export interface BackupPayload {
  app: 'LEO ClimateCare';
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

export async function exportDatabaseBackup(): Promise<BackupPayload> {
  const tables: Record<string, unknown[]> = {};
  for (const table of db.tables) {
    tables[table.name] = await table.toArray();
  }
  return {
    app: 'LEO ClimateCare',
    schemaVersion: DB_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export async function downloadBackupJson() {
  const payload = await exportDatabaseBackup();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `leo-climatecare-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function validateAndRestoreBackup(payload: unknown): Promise<{ success: boolean; message: string }> {
  if (!payload || typeof payload !== 'object') {
    return { success: false, message: 'Invalid backup file structure.' };
  }
  const p = payload as BackupPayload;
  if (p.app !== 'LEO ClimateCare' || !p.tables || typeof p.tables !== 'object') {
    return { success: false, message: 'Backup file does not belong to LEO ClimateCare.' };
  }
  if (p.schemaVersion > DB_SCHEMA_VERSION) {
    return { success: false, message: `Unsupported future schema version (${p.schemaVersion}).` };
  }

  // Basic duplicate ID check on core tables
  for (const core of ['customers', 'equipment', 'serviceTickets', 'amcContracts']) {
    const rows = p.tables[core];
    if (Array.isArray(rows)) {
      const ids = new Set<string>();
      for (const r of rows as Array<{ id?: string }>) {
        if (!r || !r.id) return { success: false, message: `Missing ID in table "${core}".` };
        if (ids.has(r.id)) return { success: false, message: `Duplicate ID "${r.id}" detected in "${core}".` };
        ids.add(r.id);
      }
    }
  }

  try {
    await db.transaction('rw', db.tables, async () => {
      for (const table of db.tables) {
        const rows = p.tables[table.name];
        if (Array.isArray(rows)) {
          await table.clear();
          if (rows.length > 0) {
            await table.bulkPut(rows);
          }
        }
      }
    });
    return { success: true, message: 'Backup validated and restored transactionally.' };
  } catch (err) {
    return { success: false, message: `Restore failed and rolled back: ${(err as Error).message}` };
  }
}

export async function resetDemoDatabase(confirmationText: string): Promise<{ success: boolean; message: string }> {
  if (confirmationText.trim() !== 'RESET') {
    return { success: false, message: 'Please type RESET in uppercase to confirm.' };
  }
  await seedDatabase();
  return { success: true, message: 'Demonstration data has been reset cleanly.' };
}
