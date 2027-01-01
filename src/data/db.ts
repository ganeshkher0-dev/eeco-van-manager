import { DBSchema, IDBPDatabase, openDB } from 'idb';
import { todayISO } from '../domain/date';
import { AllData, ID, OfficePassenger, STORE_NAMES, StoreName, StoreRecords } from '../domain/types';

export const DB_NAME = 'eeco-van-manager';

interface EecoDB extends DBSchema {
  students: { key: ID; value: StoreRecords['students'] };
  officePassengers: { key: ID; value: StoreRecords['officePassengers'] };
  attendance: { key: ID; value: StoreRecords['attendance']; indexes: { byDate: string; byStudent: string } };
  trips: { key: ID; value: StoreRecords['trips']; indexes: { byDate: string; byPassenger: string } };
  fuelLogs: { key: ID; value: StoreRecords['fuelLogs']; indexes: { byDate: string } };
  ledgerEntries: { key: ID; value: StoreRecords['ledgerEntries']; indexes: { byDate: string; byParty: string } };
  odoLogs: { key: ID; value: StoreRecords['odoLogs']; indexes: { byDate: string } };
  vehicleDocs: { key: ID; value: StoreRecords['vehicleDocs'] };
  profile: { key: ID; value: StoreRecords['profile'] };
}

export const newId = (): ID =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export const defaultPassenger = (): OfficePassenger => ({
  id: newId(),
  name: 'Fusion Company Madam',
  company: 'Fusion Company',
  billing: { kind: 'PerTrip', rateRs: 0 },
  active: true,
  createdAt: todayISO(),
});

let dbPromise: Promise<IDBPDatabase<EecoDB>> | null = null;

export function getDb(): Promise<IDBPDatabase<EecoDB>> {
  dbPromise ??= openDB<EecoDB>(DB_NAME, 2, {
    // The seed below runs only when the database is first created, so a deleted default never comes back.
    upgrade(db, oldVersion, _newVersion, tx) {
      // Version 2 added the van profile; existing data is left as it is.
      if (oldVersion < 2) db.createObjectStore('profile', { keyPath: 'id' });
      if (oldVersion >= 1) return;
      for (const name of ['students', 'officePassengers', 'vehicleDocs'] as const) {
        db.createObjectStore(name, { keyPath: 'id' });
      }
      const attendance = db.createObjectStore('attendance', { keyPath: 'id' });
      attendance.createIndex('byDate', 'date');
      attendance.createIndex('byStudent', 'studentId');
      const trips = db.createObjectStore('trips', { keyPath: 'id' });
      trips.createIndex('byDate', 'date');
      trips.createIndex('byPassenger', 'passengerId');
      db.createObjectStore('fuelLogs', { keyPath: 'id' }).createIndex('byDate', 'date');
      const ledger = db.createObjectStore('ledgerEntries', { keyPath: 'id' });
      ledger.createIndex('byDate', 'date');
      ledger.createIndex('byParty', 'partyId');
      db.createObjectStore('odoLogs', { keyPath: 'id' }).createIndex('byDate', 'date');
      void tx.objectStore('officePassengers').put(defaultPassenger());
    },
  });
  // A failed open must not be cached, so the next call can retry.
  dbPromise.catch(() => (dbPromise = null));
  return dbPromise;
}

export async function getAll<K extends StoreName>(store: K): Promise<StoreRecords[K][]> {
  return (await (await getDb()).getAll(store as StoreName)) as StoreRecords[K][];
}

export async function put<K extends StoreName>(store: K, record: StoreRecords[K]): Promise<void> {
  await (await getDb()).put(store as StoreName, record);
}

export async function remove(store: StoreName, id: ID): Promise<void> {
  await (await getDb()).delete(store, id);
}

export async function readAll(): Promise<AllData> {
  const rows = await Promise.all(STORE_NAMES.map((name) => getAll(name)));
  return Object.fromEntries(STORE_NAMES.map((name, i) => [name, rows[i]])) as unknown as AllData;
}

/** Replace every store in a single transaction: all or nothing. */
export async function replaceAll(data: AllData): Promise<void> {
  const tx = (await getDb()).transaction(STORE_NAMES, 'readwrite');
  try {
    for (const name of STORE_NAMES) {
      const store = tx.objectStore(name);
      await store.clear();
      for (const record of data[name]) await store.put(record);
    }
    await tx.done;
  } catch (error) {
    try {
      tx.abort();
    } catch {
      // already aborted
    }
    await tx.done.catch(() => {});
    throw error;
  }
}
