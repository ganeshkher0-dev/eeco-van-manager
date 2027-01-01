import { AllData, BackupEnvelope, STORE_NAMES, StoreName } from '../domain/types';
import { todayISO } from '../domain/date';
import { readAll, replaceAll } from './db';

type Check = (v: unknown) => boolean;
const str: Check = (v) => typeof v === 'string';
const num: Check = (v) => typeof v === 'number' && Number.isFinite(v);
const bool: Check = (v) => typeof v === 'boolean';
const billing: Check = (v) => {
  const b = v as { kind?: string; amountRs?: unknown; rateRs?: unknown } | null;
  return (b?.kind === 'MonthlyPackage' && num(b.amountRs)) || (b?.kind === 'PerTrip' && num(b.rateRs));
};

/** Required fields per store; screens rely on these being present. */
const SHAPES: Record<StoreName, Record<string, Check>> = {
  students: {
    id: str, name: str, monthlyFeeRs: num, active: bool,
    feeHistory: (v) => v === undefined ||
      (Array.isArray(v) && v.every((h) => str(h?.from) && num(h?.amountRs))),
  },
  officePassengers: { id: str, name: str, company: str, billing, active: bool },
  attendance: { id: str, studentId: str, date: str, session: str, status: str },
  trips: { id: str, passengerId: str, date: str, startKm: num, endKm: num, chargeRs: num, paymentStatus: str },
  fuelLogs: { id: str, date: str, fuelType: str, amountRs: num, quantity: num },
  ledgerEntries: { id: str, date: str, kind: str, category: str, amountRs: num },
  odoLogs: { id: str, date: str, startKm: num, endKm: num },
  vehicleDocs: { id: str, kind: str, dueDate: str },
  profile: {
    id: str, vehicleNumber: str, driverName: str, driverPhone: str,
    photo: (v) => v === undefined || (typeof v === 'string' && v.startsWith('data:image/')),
  },
};

export function buildEnvelope(stores: AllData, now = new Date()): BackupEnvelope {
  return { schemaVersion: 1, exportedAt: now.toISOString(), stores };
}

export function parseEnvelope(text: string): BackupEnvelope {
  const invalid = new Error('Backup file invalid');
  let data: BackupEnvelope;
  try {
    data = JSON.parse(text) as BackupEnvelope;
  } catch {
    throw invalid;
  }
  if (data?.schemaVersion !== 1 || !data.stores) throw invalid;
  data.stores.profile ??= []; // backups made before the van profile existed
  for (const name of STORE_NAMES) {
    const rows: unknown = data.stores[name];
    const ok =
      Array.isArray(rows) &&
      rows.every(
        (row) => row !== null && typeof row === 'object' &&
          Object.entries(SHAPES[name]).every(([key, check]) => check((row as Record<string, unknown>)[key])),
      );
    if (!ok) throw invalid;
  }
  return data;
}

/** Validates first; current data is untouched when the file is bad. */
export async function restoreBackup(text: string): Promise<void> {
  await replaceAll(parseEnvelope(text).stores);
}

export async function exportBackup(): Promise<void> {
  const json = JSON.stringify(buildEnvelope(await readAll()));
  const filename = `eeco-backup-${todayISO()}.json`;
  const file = new File([json], filename, { type: 'application/json' });
  const url = URL.createObjectURL(file);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
  } catch (error) {
    if (!navigator.canShare?.({ files: [file] })) throw error;
    await navigator.share({ files: [file], title: filename });
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
