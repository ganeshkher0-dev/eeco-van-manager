import { useState } from 'react';
import { attendanceRecord } from '../data/attendance';
import { useCollection } from '../data/useCollection';
import { todayISO } from '../domain/date';
import { attendanceMonthSummary, monthKey } from '../domain/selectors';
import { AttendanceStatus, Session } from '../domain/types';

const SESSIONS: Session[] = ['Pickup', 'Drop'];
const STATUSES: AttendanceStatus[] = ['Present', 'Absent', 'Holiday'];
const COLORS: Record<AttendanceStatus, string> = {
  Present: 'bg-accent-600 text-white',
  Absent: 'bg-red-600 text-white',
  Holiday: 'bg-amber-500 text-white',
};

export function AttendanceScreen() {
  const students = useCollection('students');
  const attendance = useCollection('attendance');
  const [date, setDate] = useState(todayISO);
  const month = monthKey(date);
  const totals = attendanceMonthSummary(attendance.rows, month);
  const byName = [...students.rows].sort((a, b) => a.name.localeCompare(b.name));
  const active = byName.filter((s) => s.active);
  // Month table also keeps students who became inactive but have marks that month.
  const inGrid = byName.filter((s) => s.active || totals[s.id]);

  const find = (studentId: string, session: Session) =>
    attendance.rows.find((a) => a.studentId === studentId && a.date === date && a.session === session);

  return (
    <section className="mx-auto w-full max-w-lg space-y-3 px-4 py-4">
      <input type="date" className="field" aria-label="Date" value={date}
        onChange={(e) => e.target.value && setDate(e.target.value)} />
      {!students.loading && active.length === 0 && <p className="card">No active students. Add them in Kids.</p>}
      {active.map((s) => (
        <article key={s.id} className="card space-y-2">
          <p className="font-semibold">{s.name}</p>
          {SESSIONS.map((session) => {
            const current = find(s.id, session);
            return (
              <div key={session} className="space-y-1">
                <div className="flex items-center gap-1">
                  <span className="w-14 text-sm">{session}</span>
                  {STATUSES.map((status) => (
                    <button key={status} type="button" aria-label={`${s.name} ${session} ${status}`}
                      aria-pressed={current?.status === status}
                      className={`tap-target flex-1 px-1 text-sm ${current?.status === status ? COLORS[status] : 'bg-warm-200 text-warm-900 dark:bg-warm-800 dark:text-warm-100'}`}
                      onClick={() => attendance.save(attendanceRecord(s.id, date, session, status, current?.note))}>
                      {status}
                    </button>
                  ))}
                </div>
                {current && (
                  <input key={current.id} className="field text-sm" placeholder="Note (optional)"
                    aria-label={`${s.name} ${session} note`} defaultValue={current.note ?? ''}
                    onBlur={(e) => e.target.value !== (current.note ?? '') &&
                      attendance.save({ ...current, note: e.target.value })} />
                )}
              </div>
            );
          })}
        </article>
      ))}
      {inGrid.length > 0 && (
        <table className="card w-full text-sm">
          <caption className="py-2 text-left font-semibold">Month {month} (Pickup and Drop counted separately)</caption>
          <thead>
            <tr className="text-left"><th className="p-2">Name</th><th className="p-2">Present</th><th className="p-2">Absent</th></tr>
          </thead>
          <tbody>
            {inGrid.map((s) => (
              <tr key={s.id}>
                <td className="p-2">{s.name}</td>
                <td className="p-2">{totals[s.id]?.present ?? 0}</td>
                <td className="p-2">{totals[s.id]?.absent ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
