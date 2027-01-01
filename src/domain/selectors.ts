import type {
  AllData, AttendanceRecord, FuelLog, ID, ISODate, LedgerEntry, MonthKey, OdoLog, OfficePassenger, Student, TripLog,
} from './types';

const sum = <T>(rows: T[], value: (row: T) => number) => rows.reduce((total, row) => total + value(row), 0);
const round1 = (n: number) => Math.round(n * 10) / 10;

export const monthKey = (d: ISODate): MonthKey => d.slice(0, 7);
export const inMonth = (record: { date: ISODate }, m: MonthKey) => monthKey(record.date) === m;

/** Money actually received: entries marked Pending are not yet income. */
const isReceived = (e: LedgerEntry) => e.kind === 'Income' && e.paymentStatus !== 'Pending';

export function todayCounts(students: Student[], attendance: AttendanceRecord[], d: ISODate) {
  let presentStudents = 0;
  let absentStudents = 0;
  for (const s of students) {
    if (!s.active) continue;
    const marks = attendance.filter((a) => a.studentId === s.id && a.date === d);
    if (marks.some((a) => a.status === 'Present')) presentStudents++;
    else if (marks.some((a) => a.status === 'Absent')) absentStudents++;
  }
  return { presentStudents, absentStudents };
}

/** Totals count sessions: one day with Pickup and Drop Present counts 2. */
export function attendanceMonthSummary(attendance: AttendanceRecord[], m: MonthKey) {
  const result: Record<ID, { present: number; absent: number }> = {};
  for (const a of attendance) {
    if (!inMonth(a, m)) continue;
    const row = (result[a.studentId] ??= { present: 0, absent: 0 });
    if (a.status === 'Present') row.present++;
    if (a.status === 'Absent') row.absent++;
  }
  return result;
}

export const tripKm = (t: { startKm: number; endKm: number }) => t.endKm - t.startKm;

export function tripsMonthSummary(trips: TripLog[], m: MonthKey) {
  const rows = new Map<ID, { passengerId: ID; trips: number; km: number; earnedRs: number; pendingRs: number }>();
  for (const t of trips) {
    if (!inMonth(t, m)) continue;
    const row = rows.get(t.passengerId) ?? { passengerId: t.passengerId, trips: 0, km: 0, earnedRs: 0, pendingRs: 0 };
    row.trips++;
    row.km += tripKm(t);
    row.earnedRs += t.chargeRs;
    if (t.paymentStatus === 'Pending') row.pendingRs += t.chargeRs;
    rows.set(t.passengerId, row);
  }
  return [...rows.values()];
}

export function fuelMonthSummary(fuel: FuelLog[], odo: OdoLog[], m: MonthKey) {
  const rows = fuel.filter((f) => inMonth(f, m));
  const totalRs = sum(rows, (f) => f.amountRs);
  const totalKgCng = sum(rows.filter((f) => f.fuelType === 'CNG'), (f) => f.quantity);
  const totalKm = sum(odo.filter((o) => inMonth(o, m)), tripKm);
  return {
    totalRs,
    totalKgCng,
    totalKm,
    avgKmPerKg: totalKm > 0 && totalKgCng > 0 ? round1(totalKm / totalKgCng) : undefined,
    costPerKm: totalKm > 0 ? round1(totalRs / totalKm) : undefined,
  };
}

export function monthTotals(entries: LedgerEntry[], m: MonthKey) {
  const rows = entries.filter((e) => inMonth(e, m));
  const incomeRs = sum(rows.filter(isReceived), (e) => e.amountRs);
  const expenseRs = sum(rows.filter((e) => e.kind === 'Expense'), (e) => e.amountRs);
  return { incomeRs, expenseRs, netProfitRs: incomeRs - expenseRs };
}

const receivedFrom = (ledger: LedgerEntry[], partyId: ID, category: string, m: MonthKey) =>
  sum(
    ledger.filter((e) => isReceived(e) && e.partyId === partyId && e.category === category && inMonth(e, m)),
    (e) => e.amountRs,
  );

export function feeFor(s: Student, m: MonthKey): number {
  const history = [...(s.feeHistory ?? [])].sort((a, b) => a.from.localeCompare(b.from));
  if (history.length === 0) return s.monthlyFeeRs;
  return (history.filter((h) => h.from <= m).pop() ?? history[0]).amountRs;
}

/** Fee history after the fee is edited in month m; earlier months keep the old fee. */
export function changeFee(s: Student, amountRs: number, m: MonthKey): Student['feeHistory'] {
  if (amountRs === s.monthlyFeeRs) return s.feeHistory;
  const history = s.feeHistory ?? [{ from: '0000-01', amountRs: s.monthlyFeeRs }];
  return [...history.filter((h) => h.from !== m), { from: m, amountRs }];
}

/**
 * Dues carry forward. A student is charged for every month up to m that has
 * attendance; all fee money received up to m is set off against it.
 */
export function studentDue(s: Student, attendance: AttendanceRecord[], ledger: LedgerEntry[], m: MonthKey): number {
  const months = new Set(
    attendance.filter((a) => a.studentId === s.id && monthKey(a.date) <= m).map((a) => monthKey(a.date)),
  );
  const paid = sum(
    ledger.filter((e) => isReceived(e) && e.partyId === s.id && e.category === 'StudentFee' && monthKey(e.date) <= m),
    (e) => e.amountRs,
  );
  return Math.max(0, sum([...months], (month) => feeFor(s, month)) - paid);
}

/** Office dues are the trips still marked Pending; paying is done by marking them Paid. */
export function pendingKhata(
  students: Student[], passengers: OfficePassenger[], attendance: AttendanceRecord[],
  trips: TripLog[], ledger: LedgerEntry[], m: MonthKey,
) {
  const studentRows = students
    .map((s) => ({ id: s.id, name: s.name, monthsDueRs: studentDue(s, attendance, ledger, m) }))
    .filter((r) => r.monthsDueRs > 0);
  const officeRows = passengers
    .map((p) => ({
      id: p.id,
      name: p.name,
      pendingTripRs: sum(
        trips.filter((t) => t.passengerId === p.id && t.paymentStatus === 'Pending' && monthKey(t.date) <= m),
        (t) => t.chargeRs,
      ),
    }))
    .filter((r) => r.pendingTripRs > 0);
  return { studentRows, officeRows };
}

export function dashboardForToday(data: AllData, d: ISODate, m: MonthKey) {
  const today = data.ledgerEntries.filter((e) => e.date === d);
  const khata = pendingKhata(data.students, data.officePassengers, data.attendance, data.trips, data.ledgerEntries, m);
  return {
    ...todayCounts(data.students, data.attendance, d),
    todayIncomeRs: sum(today.filter(isReceived), (e) => e.amountRs),
    todayExpenseRs: sum(today.filter((e) => e.kind === 'Expense'), (e) => e.amountRs),
    netProfitRs: monthTotals(data.ledgerEntries, m).netProfitRs,
    pendingFeesCount: khata.studentRows.length,
  };
}

export function reportForMonth(data: AllData, m: MonthKey) {
  const attendance = attendanceMonthSummary(data.attendance, m);
  const trips = tripsMonthSummary(data.trips, m);
  const khata = pendingKhata(data.students, data.officePassengers, data.attendance, data.trips, data.ledgerEntries, m);
  return {
    month: m,
    financial: monthTotals(data.ledgerEntries, m),
    students: data.students.map((s) => ({
      name: s.name,
      classSection: s.classSection,
      present: attendance[s.id]?.present ?? 0,
      absent: attendance[s.id]?.absent ?? 0,
      paidRs: receivedFrom(data.ledgerEntries, s.id, 'StudentFee', m),
      pendingRs: khata.studentRows.find((r) => r.id === s.id)?.monthsDueRs ?? 0,
    })),
    office: trips.map((row) => {
      const p = data.officePassengers.find((x) => x.id === row.passengerId);
      return { ...row, name: p?.name ?? 'Deleted passenger', company: p?.company ?? '' };
    }),
    fuelRows: data.fuelLogs.filter((f) => inMonth(f, m)),
    fuel: fuelMonthSummary(data.fuelLogs, data.odoLogs, m),
    expenses: data.ledgerEntries.filter((e) => e.kind === 'Expense' && inMonth(e, m)),
  };
}
