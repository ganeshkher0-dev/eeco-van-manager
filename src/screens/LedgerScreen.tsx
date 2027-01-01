import { Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import Button from '../components/Button';
import { Field, formText } from '../components/Field';
import { newId } from '../data/db';
import { isAutoEntry } from '../data/linked';
import { useCollection } from '../data/useCollection';
import { todayISO } from '../domain/date';
import { inMonth, monthKey, monthTotals, pendingKhata } from '../domain/selectors';
import { EXPENSE_CATEGORIES, LedgerEntry, PayMode, PaymentStatus } from '../domain/types';
import { isWholeRs, parseAmount } from '../domain/validation';
import { useToast } from '../shell/Toast';

const LABELS: Record<string, string> = {
  StudentFee: 'Student fee', OfficeTrip: 'Office payment', ExtraBooking: 'Extra booking', CNGFuel: 'CNG / Fuel',
  ServicingRepairs: 'Servicing / Repairs', OilTyre: 'Oil / Tyre', TollParking: 'Toll / Parking',
  Challan: 'Challan', DriverHelper: 'Driver / Helper', Cleaning: 'Cleaning', Other: 'Other',
};
const TABS = ['Income', 'Expense', 'Khata'] as const;

export function LedgerScreen() {
  const ledger = useCollection('ledgerEntries');
  const students = useCollection('students');
  const passengers = useCollection('officePassengers');
  const attendance = useCollection('attendance');
  const trips = useCollection('trips');
  const toast = useToast();
  const [month, setMonth] = useState(() => monthKey(todayISO()));
  const [tab, setTab] = useState<(typeof TABS)[number]>('Income');
  const [category, setCategory] = useState('StudentFee');
  const [error, setError] = useState('');

  const totals = monthTotals(ledger.rows, month);
  const khata = pendingKhata(students.rows, passengers.rows, attendance.rows, trips.rows, ledger.rows, month);
  const partyName = (e: LedgerEntry) =>
    [...students.rows, ...passengers.rows].find((p) => p.id === e.partyId)?.name;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const amountRs = parseAmount(formText(form, 'amount'));
    const partyId = formText(form, 'party') || undefined;
    if (!isWholeRs(amountRs) || amountRs === 0) return setError('Enter amount in whole Rs.');
    const income = tab === 'Income';
    const kindOfCategory = income ? category : formText(form, 'category');
    if (income && category !== 'ExtraBooking' && !partyId) return setError('Select a name');
    if (income && category === 'OfficeTrip' && trips.rows.some((t) => t.passengerId === partyId && t.paymentStatus === 'Pending')) {
      return setError('This person has pending trips. Use "Got Cash / Got UPI" on the Trips screen.');
    }
    setError('');
    const saved = await ledger.save({
      id: newId(), kind: income ? 'Income' : 'Expense', category: kindOfCategory, amountRs,
      date: formText(form, 'date') || todayISO(), note: formText(form, 'note'),
      ...(income && {
        partyId,
        partyKind: category === 'StudentFee' ? 'Student' : category === 'OfficeTrip' ? 'OfficePassenger' : undefined,
        paymentStatus: formText(form, 'status') as PaymentStatus,
        payMode: formText(form, 'mode') as PayMode,
      }),
    });
    if (saved) {
      toast.success('Saved');
      element.reset();
    }
  };

  const parties = category === 'StudentFee' ? students.rows : passengers.rows;

  return (
    <section className="mx-auto w-full max-w-lg space-y-3 px-4 py-4">
      <input type="month" className="field" aria-label="Month" value={month}
        onChange={(e) => e.target.value && setMonth(e.target.value)} />
      <div className="card text-center">
        <p className="text-sm">Net profit</p>
        <p className={`text-3xl font-bold ${totals.netProfitRs < 0 ? 'text-red-600' : 'text-accent-600'}`}>Rs. {totals.netProfitRs}</p>
        <p className="text-sm">Income Rs. {totals.incomeRs} · Expense Rs. {totals.expenseRs}</p>
      </div>
      <div className="flex gap-2">
        {TABS.map((t) => (
          <Button key={t} variant={tab === t ? 'primary' : 'secondary'} className="flex-1"
            onClick={() => { setTab(t); setError(''); }}>{t}</Button>
        ))}
      </div>

      {tab === 'Khata' ? (
        <>
          <p className="text-sm opacity-70">All money still due up to the end of {month}.</p>
          {khata.studentRows.length + khata.officeRows.length === 0 && <p className="card">Nothing pending.</p>}
          {[
            ...khata.studentRows.map((r) => ({ id: r.id, name: r.name, rs: r.monthsDueRs, type: 'Student fee' })),
            ...khata.officeRows.map((r) => ({ id: r.id, name: r.name, rs: r.pendingTripRs, type: 'Office trips' })),
          ].map((r) => (
            <div key={r.id} className="card flex justify-between">
              <p className="font-medium">{r.name}<span className="block text-xs opacity-70">{r.type}</span></p>
              <p className="font-bold text-red-600">Rs. {r.rs}</p>
            </div>
          ))}
        </>
      ) : (
        <>
          <form key={tab} onSubmit={submit} noValidate className="card space-y-3">
            {tab === 'Income' ? (
              <>
                <Field label="Type">
                  <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
                    {['StudentFee', 'OfficeTrip', 'ExtraBooking'].map((c) => <option key={c} value={c}>{LABELS[c]}</option>)}
                  </select>
                </Field>
                {category !== 'ExtraBooking' && (
                  <Field label="Name">
                    <select key={category} name="party" className="field">
                      <option value="">Select</option>
                      {parties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </Field>
                )}
              </>
            ) : (
              <Field label="Category">
                <select name="category" className="field">
                  {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{LABELS[c]}</option>)}
                </select>
              </Field>
            )}
            <Field label="Date"><input name="date" type="date" className="field" defaultValue={todayISO()} /></Field>
            <Field label="Amount (Rs.)"><input name="amount" inputMode="numeric" className="field" /></Field>
            {tab === 'Income' && (
              <div className="grid grid-cols-2 gap-2">
                <Field label="Status"><select name="status" className="field"><option>Paid</option><option>Partial</option><option>Pending</option></select></Field>
                <Field label="Mode"><select name="mode" className="field"><option>Cash</option><option>UPI</option></select></Field>
              </div>
            )}
            <Field label="Note"><input name="note" className="field" /></Field>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" className="w-full">Save {tab.toLowerCase()}</Button>
          </form>
          {ledger.rows.filter((e) => e.kind === tab && inMonth(e, month))
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((e) => (
              <article key={e.id} className="card flex items-center justify-between gap-2">
                <p className="text-sm">
                  <b>Rs. {e.amountRs}</b> · {LABELS[e.category] ?? e.category} {partyName(e)}<br />
                  <span className="opacity-70">{e.date} {e.paymentStatus} {e.payMode} {e.note}</span>
                </p>
                {isAutoEntry(e) ? (
                  <span className="text-xs opacity-70">Auto</span>
                ) : (
                  <Button variant="secondary" aria-label="Delete entry"
                    onClick={() => window.confirm(`Delete entry of Rs. ${e.amountRs} on ${e.date}?`) && ledger.remove(e.id)}>
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                )}
              </article>
            ))}
        </>
      )}
    </section>
  );
}
