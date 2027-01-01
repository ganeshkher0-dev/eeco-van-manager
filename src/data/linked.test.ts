import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { changeFee, feeFor, monthTotals, pendingKhata, studentDue } from '../domain/selectors';
import { Student, TripLog } from '../domain/types';
import { attendanceRecord } from './attendance';
import { getAll } from './db';
import { removeFuel, removeTrip, saveFuel, saveTrip } from './linked';

const trip: TripLog = {
  id: 't1', passengerId: 'p1', date: '2026-11-20', tripType: 'Both', startKm: 10, endKm: 30, chargeRs: 200, paymentStatus: 'Pending',
};
const passenger = {
  id: 'p1', name: 'P', company: 'Fusion Company', billing: { kind: 'PerTrip' as const, rateRs: 200 }, active: true, createdAt: '2026-11-01',
};
const student: Student = { id: 's1', name: 'A', monthlyFeeRs: 1000, active: true, createdAt: '2026-11-01' };
const ledger = () => getAll('ledgerEntries');

describe('linked money entries', () => {
  it('a trip is counted once, only while Paid', async () => {
    await saveTrip(trip);
    expect(await ledger()).toEqual([]);
    expect(pendingKhata([], [passenger], [], [trip], [], '2026-12').officeRows[0].pendingTripRs).toBe(200);

    const paid = { ...trip, paymentStatus: 'Paid' as const };
    await saveTrip(paid, { date: '2026-12-02', payMode: 'UPI' });
    await saveTrip(paid, { date: '2026-12-02', payMode: 'UPI' });
    expect(monthTotals(await ledger(), '2026-12').incomeRs).toBe(200);
    expect(monthTotals(await ledger(), '2026-11').incomeRs).toBe(0);

    await saveTrip(trip);
    expect(await ledger()).toEqual([]);
    await saveTrip(paid);
    await removeTrip('t1');
    expect(await ledger()).toEqual([]);
  });

  it('a refill becomes one expense and leaves with it', async () => {
    await saveFuel({ id: 'f1', date: '2026-12-27', fuelType: 'CNG', amountRs: 500, quantity: 6 });
    expect(monthTotals(await ledger(), '2026-12').expenseRs).toBe(500);
    await removeFuel('f1');
    expect(await ledger()).toEqual([]);
  });

  it('dues carry forward and a new fee does not change old months', () => {
    const marks = ['2026-11-03', '2026-12-03'].map((d) => attendanceRecord('s1', d, 'Pickup', 'Present'));
    const raised = { ...student, monthlyFeeRs: 1200, feeHistory: changeFee(student, 1200, '2026-12') };
    expect([feeFor(raised, '2026-11'), feeFor(raised, '2026-12')]).toEqual([1000, 1200]);
    expect(studentDue(raised, marks, [], '2026-12')).toBe(2200);
    const pay = [{ id: 'e', date: '2026-12-05', kind: 'Income' as const, category: 'StudentFee', amountRs: 1500, partyId: 's1' }];
    expect(studentDue(raised, marks, pay, '2026-12')).toBe(700);
    expect(studentDue({ ...raised, active: false }, marks, pay, '2027-03')).toBe(700);
  });
});
