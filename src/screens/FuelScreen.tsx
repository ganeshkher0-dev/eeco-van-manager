import { Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import Button from '../components/Button';
import { Field, formText } from '../components/Field';
import { newId } from '../data/db';
import { removeFuel, saveFuel } from '../data/linked';
import { useCollection } from '../data/useCollection';
import { todayISO } from '../domain/date';
import { fuelMonthSummary, inMonth, monthKey } from '../domain/selectors';
import { FuelType } from '../domain/types';
import { isNonNegative, isWholeRs, parseAmount } from '../domain/validation';
import { useToast } from '../shell/Toast';

export function FuelScreen() {
  const fuel = useCollection('fuelLogs');
  const odo = useCollection('odoLogs');
  const toast = useToast();
  const [month, setMonth] = useState(() => monthKey(todayISO()));
  const [error, setError] = useState('');
  const summary = fuelMonthSummary(fuel.rows, odo.rows, month);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const amountRs = parseAmount(formText(form, 'amount'));
    const quantity = parseAmount(formText(form, 'quantity'));
    const odometer = formText(form, 'odometer');
    if (!isWholeRs(amountRs) || amountRs === 0) return setError('Enter amount in whole Rs.');
    if (!isNonNegative(quantity) || quantity === 0) return setError('Enter quantity');
    if (odometer && !isNonNegative(Number(odometer))) return setError('Check odometer KM');
    setError('');
    const record = {
      id: newId(), date: formText(form, 'date') || todayISO(), fuelType: formText(form, 'fuelType') as FuelType,
      amountRs, quantity, pumpName: formText(form, 'pump'), odometerKm: odometer ? Number(odometer) : undefined,
    };
    if (await fuel.change(() => saveFuel(record))) {
      toast.success('Saved and added to expenses');
      element.reset();
    }
  };

  return (
    <section className="mx-auto w-full max-w-lg space-y-3 px-4 py-4">
      <form onSubmit={submit} noValidate className="card space-y-3">
        <Field label="Date"><input name="date" type="date" className="field" defaultValue={todayISO()} /></Field>
        <Field label="Fuel type"><select name="fuelType" className="field"><option>CNG</option><option>Petrol</option></select></Field>
        <Field label="Amount (Rs.)"><input name="amount" inputMode="numeric" className="field" /></Field>
        <Field label="Quantity (kg / litre)"><input name="quantity" inputMode="decimal" className="field" /></Field>
        <Field label="Pump name"><input name="pump" className="field" /></Field>
        <Field label="Odometer KM"><input name="odometer" inputMode="numeric" className="field" /></Field>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" className="w-full">Save refill</Button>
      </form>

      <input type="month" className="field" aria-label="Month" value={month}
        onChange={(e) => e.target.value && setMonth(e.target.value)} />
      <div className="card text-sm">
        <p>Total: <b>Rs. {summary.totalRs}</b> · CNG: <b>{Math.round(summary.totalKgCng * 100) / 100} kg</b></p>
        <p>KM per kg: <b>{summary.avgKmPerKg ?? '—'}</b> · Cost per KM: <b>{summary.costPerKm ?? '—'}</b></p>
        {summary.totalKm === 0 && <p className="opacity-70">Mileage needs daily KM entries (Vehicle screen, coming next).</p>}
      </div>
      {fuel.rows.filter((f) => inMonth(f, month)).sort((a, b) => b.date.localeCompare(a.date)).map((f) => (
        <article key={f.id} className="card flex items-center justify-between gap-2">
          <p className="text-sm">
            <b>Rs. {f.amountRs}</b> · {f.fuelType} {f.quantity}<br />
            <span className="opacity-70">{f.date} {f.pumpName} {f.odometerKm ? `· ${f.odometerKm} KM` : ''}</span>
          </p>
          <Button variant="secondary" aria-label="Delete refill"
            onClick={() => window.confirm(`Delete refill of Rs. ${f.amountRs} on ${f.date}?`) && fuel.change(() => removeFuel(f.id))}>
            <Trash2 className="h-4 w-4" aria-hidden />
          </Button>
        </article>
      ))}
    </section>
  );
}
