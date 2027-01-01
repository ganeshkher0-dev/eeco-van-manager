import { Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import Button from '../components/Button';
import { Field, formText } from '../components/Field';
import { newId } from '../data/db';
import { removeTrip, saveTrip } from '../data/linked';
import { useCollection } from '../data/useCollection';
import { todayISO } from '../domain/date';
import { inMonth, monthKey, tripKm, tripsMonthSummary } from '../domain/selectors';
import { PayMode, TripLog } from '../domain/types';
import { isValidKmRange, isWholeRs, parseAmount } from '../domain/validation';
import { useToast } from '../shell/Toast';

export function TripsScreen() {
  const passengers = useCollection('officePassengers');
  const trips = useCollection('trips');
  const toast = useToast();
  const [month, setMonth] = useState(() => monthKey(todayISO()));
  const [passengerId, setPassengerId] = useState('');
  const [startKm, setStartKm] = useState('');
  const [endKm, setEndKm] = useState('');
  const [charge, setCharge] = useState('');
  const [error, setError] = useState('');

  const nameOf = (id: string) => passengers.rows.find((p) => p.id === id)?.name ?? 'Deleted passenger';
  const validKm = isValidKmRange(parseAmount(startKm), parseAmount(endKm));

  const choose = (id: string) => {
    setPassengerId(id);
    const billing = passengers.rows.find((p) => p.id === id)?.billing;
    setCharge(billing ? String(billing.kind === 'PerTrip' ? billing.rateRs : 0) : '');
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!passengerId) return setError('Select a passenger');
    if (!validKm) return setError('Enter both KM. End KM cannot be less than start KM.');
    if (!isWholeRs(parseAmount(charge))) return setError('Enter charge in whole Rs.');
    setError('');
    const status = formText(form, 'status');
    const trip: TripLog = {
      id: newId(), passengerId, date: formText(form, 'date') || todayISO(),
      tripType: formText(form, 'tripType') as TripLog['tripType'],
      startKm: Number(startKm), endKm: Number(endKm), chargeRs: Number(charge),
      paymentStatus: status === 'Pending' ? 'Pending' : 'Paid',
    };
    const received = status === 'Pending' ? undefined : { date: trip.date, payMode: status as PayMode };
    if (await trips.change(() => saveTrip(trip, received))) {
      toast.success('Trip saved');
      setStartKm(endKm);
      setEndKm('');
    }
  };

  const markPaid = async (t: TripLog, payMode: PayMode) => {
    if (await trips.change(() => saveTrip({ ...t, paymentStatus: 'Paid' }, { date: todayISO(), payMode }))) {
      toast.success('Added to income');
    }
  };

  return (
    <section className="mx-auto w-full max-w-lg space-y-3 px-4 py-4">
      <form onSubmit={submit} noValidate className="card space-y-3">
        <Field label="Passenger">
          <select className="field" value={passengerId} onChange={(e) => choose(e.target.value)}>
            <option value="">Select</option>
            {passengers.rows.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.company})</option>)}
          </select>
        </Field>
        <Field label="Date"><input name="date" type="date" className="field" defaultValue={todayISO()} /></Field>
        <Field label="Trip type">
          <select name="tripType" className="field"><option>Pickup</option><option>Drop</option><option>Both</option></select>
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Start KM">
            <input className="field" inputMode="numeric" value={startKm} onChange={(e) => setStartKm(e.target.value)} />
          </Field>
          <Field label="End KM">
            <input className="field" inputMode="numeric" value={endKm} onChange={(e) => setEndKm(e.target.value)} />
          </Field>
        </div>
        <p className="text-sm">Total KM: <b>{validKm ? Number(endKm) - Number(startKm) : '—'}</b></p>
        <Field label="Charge (Rs.)">
          <input className="field" inputMode="numeric" value={charge} onChange={(e) => setCharge(e.target.value)} />
        </Field>
        <Field label="Payment">
          <select name="status" className="field">
            <option value="Pending">Pending</option>
            <option value="Cash">Paid - Cash</option>
            <option value="UPI">Paid - UPI</option>
          </select>
        </Field>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <Button type="submit" className="w-full">Save trip</Button>
      </form>

      <input type="month" className="field" aria-label="Month" value={month}
        onChange={(e) => e.target.value && setMonth(e.target.value)} />
      {tripsMonthSummary(trips.rows, month).map((r) => (
        <div key={r.passengerId} className="card text-sm">
          <p className="font-semibold">{nameOf(r.passengerId)}</p>
          <p>{r.trips} trips · {r.km} KM · Earned Rs. {r.earnedRs} · Pending Rs. {r.pendingRs}</p>
        </div>
      ))}
      {trips.rows.filter((t) => inMonth(t, month) || t.paymentStatus === 'Pending')
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((t) => (
          <article key={t.id} className="card">
            <p className="font-medium">{nameOf(t.passengerId)}</p>
            <p className="text-sm opacity-70">{t.date} · {t.tripType} · {tripKm(t)} KM · Rs. {t.chargeRs} · {t.paymentStatus}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {t.paymentStatus === 'Pending' ? (
                <>
                  <Button onClick={() => markPaid(t, 'Cash')}>Got Cash</Button>
                  <Button onClick={() => markPaid(t, 'UPI')}>Got UPI</Button>
                </>
              ) : (
                <Button variant="secondary" onClick={() => trips.change(() => saveTrip({ ...t, paymentStatus: 'Pending' }))}>
                  Mark Pending
                </Button>
              )}
              <Button variant="secondary" aria-label="Delete trip"
                onClick={() => window.confirm(`Delete trip of ${nameOf(t.passengerId)} on ${t.date}?`) &&
                  trips.change(() => removeTrip(t.id))}>
                <Trash2 className="h-4 w-4" aria-hidden />
              </Button>
            </div>
          </article>
        ))}
    </section>
  );
}
