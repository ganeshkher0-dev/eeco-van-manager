import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { attendanceRecord } from '../data/attendance';
import { todayISO } from './date';
import {
  attendanceMonthSummary, fuelMonthSummary, monthTotals, pendingKhata, reportForMonth, tripKm, tripsMonthSummary,
} from './selectors';
import { AllData, LedgerEntry, Student } from './types';
import { parseAmount, isNonNegative, isValidKmRange, isValidName } from './validation';

const RUNS = { numRuns: 100 };
const M = '2026-12';
const date = fc.constantFrom('2026-11-30', '2026-12-01', '2026-12-15', '2026-12-31', '2027-01-01');
const rs = fc.integer({ min: 0, max: 100000 });
const id = fc.uuid();
const sid = fc.constantFrom('s1', 's2', 's3');
const pid = fc.constantFrom('p1', 'p2');

const entry: fc.Arbitrary<LedgerEntry> = fc.record({
  id, date, amountRs: rs,
  kind: fc.constantFrom('Income' as const, 'Expense' as const),
  category: fc.constantFrom('StudentFee', 'OfficeTrip', 'Other'),
  partyId: fc.constantFrom('s1', 's2', 'p1'),
  paymentStatus: fc.constantFrom('Paid' as const, 'Partial' as const, 'Pending' as const),
});
const trip = fc
  .record({ id, date, passengerId: pid, startKm: rs, km: fc.nat(500), chargeRs: rs,
    tripType: fc.constantFrom('Pickup' as const, 'Drop' as const, 'Both' as const),
    paymentStatus: fc.constantFrom('Paid' as const, 'Pending' as const) })
  .map(({ km, ...t }) => ({ ...t, endKm: t.startKm + km }));
const mark = fc
  .record({ studentId: sid, date, session: fc.constantFrom('Pickup' as const, 'Drop' as const),
    status: fc.constantFrom('Present' as const, 'Absent' as const, 'Holiday' as const) })
  .map((a) => attendanceRecord(a.studentId, a.date, a.session, a.status));
const fuel = fc.record({ id, date, amountRs: rs, quantity: fc.nat(50), fuelType: fc.constantFrom('CNG' as const, 'Petrol' as const) });
const odo = fc.record({ id, date, startKm: rs, km: fc.nat(500) }).map(({ km, ...o }) => ({ ...o, endKm: o.startKm + km }));
const student = (sId: string): Student => ({ id: sId, name: sId, monthlyFeeRs: 1500, active: true, createdAt: '2026-11-01' });
const students = ['s1', 's2', 's3'].map(student);
const passengers = ['p1', 'p2'].map((p) => ({
  id: p, name: p, company: 'Fusion Company', billing: { kind: 'PerTrip' as const, rateRs: 100 }, active: true, createdAt: '2026-11-01',
}));
const total = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

describe('selectors (design properties)', () => {
  it('1: ledger totals are conserved', () => {
    fc.assert(fc.property(fc.array(entry), (rows) => {
      const t = monthTotals(rows, M);
      const month = rows.filter((e) => e.date.startsWith(M));
      expect(t.incomeRs).toBe(total(month.filter((e) => e.kind === 'Income' && e.paymentStatus !== 'Pending').map((e) => e.amountRs)));
      expect(t.expenseRs).toBe(total(month.filter((e) => e.kind === 'Expense').map((e) => e.amountRs)));
      expect(t.netProfitRs).toBe(t.incomeRs - t.expenseRs);
    }), RUNS);
  });

  it('2: khata is never negative and splitting a payment changes nothing', () => {
    fc.assert(fc.property(fc.array(mark), fc.array(trip), fc.array(entry), (marks, trips, ledger) => {
      const k = pendingKhata(students, passengers, marks, trips, ledger, M);
      expect(k.studentRows.every((r) => r.monthsDueRs >= 0)).toBe(true);
      expect(k.officeRows.every((r) => r.pendingTripRs >= 0)).toBe(true);
      const split = ledger.flatMap((e) => {
        const half = Math.floor(e.amountRs / 2);
        return [{ ...e, amountRs: half }, { ...e, amountRs: e.amountRs - half }];
      });
      expect(pendingKhata(students, passengers, marks, trips, split, M)).toEqual(k);
    }), RUNS);
  });

  it('3: month summaries partition the records', () => {
    fc.assert(fc.property(fc.array(mark), fc.array(trip), (marks, trips) => {
      const a = Object.values(attendanceMonthSummary(marks, M));
      expect(total(a.map((r) => r.present + r.absent))).toBe(
        marks.filter((x) => x.date.startsWith(M) && x.status !== 'Holiday').length);
      const month = trips.filter((t) => t.date.startsWith(M));
      const rows = tripsMonthSummary(trips, M);
      expect(total(rows.map((r) => r.trips))).toBe(month.length);
      expect(total(rows.map((r) => r.earnedRs))).toBe(total(month.map((t) => t.chargeRs)));
      expect(total(rows.map((r) => r.km))).toBe(total(month.map(tripKm)));
    }), RUNS);
  });

  it('4: KM differences', () => {
    fc.assert(fc.property(rs, rs, (a, b) => {
      expect(isValidKmRange(a, b)).toBe(b >= a);
      if (b >= a) expect(tripKm({ startKm: a, endKm: b })).toBe(b - a);
    }), RUNS);
  });

  it('5: fuel mileage', () => {
    fc.assert(fc.property(fc.array(fuel), fc.array(odo), (f, o) => {
      const s = fuelMonthSummary(f, o, M);
      expect(s.totalRs).toBe(total(f.filter((x) => x.date.startsWith(M)).map((x) => x.amountRs)));
      expect(s.avgKmPerKg === undefined).toBe(!(s.totalKm > 0 && s.totalKgCng > 0));
      expect(s.costPerKm === undefined).toBe(!(s.totalKm > 0));
    }), RUNS);
  });

  it('8: report matches the individual selectors', () => {
    fc.assert(fc.property(fc.array(entry), fc.array(trip), fc.array(mark), (ledgerEntries, trips, attendance) => {
      const data: AllData = { students, officePassengers: passengers, attendance, trips, ledgerEntries, fuelLogs: [], odoLogs: [], vehicleDocs: [], profile: [] };
      const r = reportForMonth(data, M);
      expect(r.financial).toEqual(monthTotals(ledgerEntries, M));
      expect(total(r.office.map((x) => x.pendingRs))).toBe(total(tripsMonthSummary(trips, M).map((x) => x.pendingRs)));
      expect(total(r.students.map((x) => x.present))).toBe(
        total(Object.values(attendanceMonthSummary(attendance, M)).map((x) => x.present)));
    }), RUNS);
  });

  it('9: names and numbers', () => {
    fc.assert(fc.property(fc.string(), fc.double(), (text, n) => {
      expect(isValidName(text)).toBe(text.trim().length >= 1);
      expect(isNonNegative(n)).toBe(Number.isFinite(n) && n >= 0);
    }), RUNS);
    expect(isNonNegative(parseAmount('  '))).toBe(false);
  });

  it('today uses the local date', () => expect(todayISO(new Date(2026, 11, 27, 1, 0))).toBe('2026-12-27'));
});
