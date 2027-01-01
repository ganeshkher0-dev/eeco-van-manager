import { FuelLog, ID, ISODate, LedgerEntry, PayMode, TripLog } from '../domain/types';
import { getDb } from './db';

/**
 * Trips and fuel refills own one ledger entry each. Both are written in the same
 * transaction, so money can never be counted twice or left behind.
 */
export async function saveTrip(trip: TripLog, received?: { date: ISODate; payMode: PayMode }): Promise<void> {
  const tx = (await getDb()).transaction(['trips', 'ledgerEntries'], 'readwrite');
  const ledger = tx.objectStore('ledgerEntries');
  await tx.objectStore('trips').put(trip);
  if (trip.paymentStatus === 'Paid' && trip.chargeRs > 0) {
    const entry: LedgerEntry = {
      id: `trip-${trip.id}`, kind: 'Income', category: 'OfficeTrip', amountRs: trip.chargeRs,
      date: received?.date ?? trip.date, partyId: trip.passengerId, partyKind: 'OfficePassenger',
      paymentStatus: 'Paid', payMode: received?.payMode ?? 'Cash',
    };
    await ledger.put(entry);
  } else {
    await ledger.delete(`trip-${trip.id}`);
  }
  await tx.done;
}

export async function removeTrip(id: ID): Promise<void> {
  const tx = (await getDb()).transaction(['trips', 'ledgerEntries'], 'readwrite');
  await tx.objectStore('trips').delete(id);
  await tx.objectStore('ledgerEntries').delete(`trip-${id}`);
  await tx.done;
}

export async function saveFuel(fuel: FuelLog): Promise<void> {
  const tx = (await getDb()).transaction(['fuelLogs', 'ledgerEntries'], 'readwrite');
  await tx.objectStore('fuelLogs').put(fuel);
  await tx.objectStore('ledgerEntries').put({
    id: `fuel-${fuel.id}`, kind: 'Expense', category: 'CNGFuel', amountRs: fuel.amountRs, date: fuel.date,
    note: [fuel.fuelType, fuel.pumpName].filter(Boolean).join(' · '),
  });
  await tx.done;
}

export async function removeFuel(id: ID): Promise<void> {
  const tx = (await getDb()).transaction(['fuelLogs', 'ledgerEntries'], 'readwrite');
  await tx.objectStore('fuelLogs').delete(id);
  await tx.objectStore('ledgerEntries').delete(`fuel-${id}`);
  await tx.done;
}

export const isAutoEntry = (e: LedgerEntry) => e.id.startsWith('trip-') || e.id.startsWith('fuel-');
