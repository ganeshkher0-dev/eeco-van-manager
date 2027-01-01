import { CalendarCheck, FileText, Fuel, LucideIcon, Receipt, Route } from 'lucide-react';
import { useEffect, useState } from 'react';
import Button from '../components/Button';
import { VanCard } from '../components/VanCard';
import { VanDriveIn } from '../components/VanDriveIn';
import { readAll } from '../data/db';
import { todayISO } from '../domain/date';
import { dashboardForToday, monthKey, monthTotals, pendingKhata } from '../domain/selectors';
import { AllData } from '../domain/types';
import { navigate, RoutePath } from '../shell/router';
import { useToast } from '../shell/Toast';

const ACTIONS: [string, RoutePath, LucideIcon][] = [
  ['Mark Attendance', '/attendance', CalendarCheck],
  ['Add CNG', '/fuel', Fuel],
  ['Add Office Trip', '/trips', Route],
  ['Add Expense', '/ledger', Receipt],
  ['Generate Monthly PDF', '/report', FileText],
];

const rs = (n: number) => `Rs. ${n.toLocaleString('en-IN')}`;

function Panel({ title, rows }: { title: string; rows: [string, string | number][] }) {
  return (
    <div className="card !p-0">
      <h2 className="border-b border-warm-200 px-4 py-2 text-sm font-semibold dark:border-warm-800">{title}</h2>
      <dl className="divide-y divide-warm-200 px-4 dark:divide-warm-800">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between py-2.5 text-sm">
            <dt className="text-warm-600 dark:text-warm-400">{label}</dt>
            <dd className="font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function DashboardScreen() {
  const [data, setData] = useState<AllData>();
  const { error } = useToast();

  useEffect(() => {
    readAll().then(setData, () => error('Storage problem — data may not load.', { persistent: true }));
  }, [error]);

  const today = todayISO();
  const month = monthKey(today);
  const stats = data && dashboardForToday(data, today, month);
  const totals = data && monthTotals(data.ledgerEntries, month);
  const khata = data &&
    pendingKhata(data.students, data.officePassengers, data.attendance, data.trips, data.ledgerEntries, month);
  const pendingRs = khata
    ? khata.studentRows.reduce((n, r) => n + r.monthsDueRs, 0) + khata.officeRows.reduce((n, r) => n + r.pendingTripRs, 0)
    : 0;

  return (
    <section className="mx-auto w-full max-w-lg space-y-3 px-4 py-4">
      <VanDriveIn />
      <VanCard />
      {stats && totals && (
        <>
          <div className="card">
            <p className="text-xs text-warm-500 dark:text-warm-400">Net profit this month</p>
            <p className={`text-3xl font-bold tabular-nums ${totals.netProfitRs < 0 ? 'text-red-600' : ''}`}>
              {rs(totals.netProfitRs)}
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-warm-200 pt-3 text-sm dark:border-warm-800">
              {([['Income', totals.incomeRs], ['Expense', totals.expenseRs], ['Pending', pendingRs]] as const).map(
                ([label, value]) => (
                  <div key={label}>
                    <p className="text-xs text-warm-500 dark:text-warm-400">{label}</p>
                    <p className="font-semibold tabular-nums">{rs(value)}</p>
                  </div>
                ),
              )}
            </div>
          </div>
          <Panel title="Today" rows={[
            ['Kids present', stats.presentStudents],
            ['Kids absent', stats.absentStudents],
            ['Income', rs(stats.todayIncomeRs)],
            ['CNG + expense', rs(stats.todayExpenseRs)],
          ]} />
          <Panel title="Kids" rows={[
            ['Active kids', data.students.filter((s) => s.active).length],
            ['Kids with pending fees', stats.pendingFeesCount],
          ]} />
        </>
      )}
      <div className="grid grid-cols-2 gap-2">
        {ACTIONS.map(([label, route, Icon]) => (
          <Button key={route} variant="secondary" className="justify-start last:col-span-2 last:justify-center"
            onClick={() => navigate(route)}>
            <Icon className="h-4 w-4 shrink-0 text-accent-600 dark:text-accent-400" aria-hidden /> {label}
          </Button>
        ))}
      </div>
    </section>
  );
}
