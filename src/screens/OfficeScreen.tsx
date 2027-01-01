import { Pencil, Phone, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import Button from '../components/Button';
import { Field, formText } from '../components/Field';
import { defaultPassenger, newId } from '../data/db';
import { useCollection } from '../data/useCollection';
import { todayISO } from '../domain/date';
import { OfficePassenger } from '../domain/types';
import { FieldErrors, validatePassenger } from '../domain/validation';
import { useToast } from '../shell/Toast';

export function OfficeScreen() {
  const { rows, loading, save, remove } = useCollection('officePassengers');
  const toast = useToast();
  const [editing, setEditing] = useState<OfficePassenger | 'new' | null>(null);
  const companies = [...new Set(['Fusion Company', ...rows.map((p) => p.company)])];

  return (
    <section className="mx-auto w-full max-w-lg space-y-3 px-4 py-4">
      <Button className="w-full" onClick={() => setEditing('new')}>Add passenger</Button>
      {!loading && !rows.some((p) => p.company === 'Fusion Company') && (
        <Button variant="secondary" className="w-full"
          onClick={async () => (await save(defaultPassenger())) && toast.success('Added. Edit to set name and rate.')}>
          Add Fusion Company madam
        </Button>
      )}
      {!loading && rows.length === 0 && <p className="card">No passengers yet.</p>}
      {[...rows].sort((a, b) => a.name.localeCompare(b.name)).map((p) => (
        <article key={p.id} className="card">
          <p className="font-semibold">{p.name}</p>
          <p className="text-sm opacity-70">
            {p.company} · {p.billing.kind === 'PerTrip' ? `Rs. ${p.billing.rateRs}/trip` : `Rs. ${p.billing.amountRs}/month`}
            {p.usualTiming && ` · ${p.usualTiming}`}
          </p>
          {(p.pickupAddress || p.dropAddress) && (
            <p className="text-sm opacity-70">{p.pickupAddress || '—'} → {p.dropAddress || '—'}</p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            {p.phone && (
              <a className="btn-secondary" href={`tel:${p.phone.replace(/[^0-9+]/g, '')}`}>
                <Phone className="h-4 w-4" aria-hidden /> {p.phone}
              </a>
            )}
            <Button variant="secondary" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}>
              <Pencil className="h-4 w-4" aria-hidden />
            </Button>
            <Button variant="secondary" aria-label={`Delete ${p.name}`}
              onClick={async () => window.confirm(`Delete ${p.name}? Trips stay, but pending money will leave the Khata list.`) &&
                (await remove(p.id)) && toast.success('Deleted')}>
              <Trash2 className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        </article>
      ))}
      {editing && (
        <PassengerForm passenger={editing === 'new' ? undefined : editing} companies={companies}
          onCancel={() => setEditing(null)}
          onSave={async (p) => {
            if (await save(p)) {
              toast.success('Saved');
              setEditing(null);
            }
          }} />
      )}
    </section>
  );
}

function PassengerForm({ passenger, companies, onSave, onCancel }: {
  passenger?: OfficePassenger; companies: string[];
  onSave: (p: OfficePassenger) => Promise<void>; onCancel: () => void;
}) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const billing = passenger?.billing;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const get = (key: string) => formText(form, key);
    const found = validatePassenger({ name: get('name'), company: get('company'), phone: get('phone'), amount: get('amount') });
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const amount = Number(get('amount'));
    void onSave({
      id: passenger?.id ?? newId(),
      createdAt: passenger?.createdAt ?? todayISO(),
      active: passenger?.active ?? true,
      name: get('name'),
      company: get('company'),
      phone: get('phone'),
      pickupAddress: get('pickupAddress'),
      dropAddress: get('dropAddress'),
      usualTiming: get('usualTiming'),
      billing: get('kind') === 'MonthlyPackage'
        ? { kind: 'MonthlyPackage', amountRs: amount }
        : { kind: 'PerTrip', rateRs: amount },
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4">
      <form onSubmit={submit} noValidate role="dialog" aria-label="Passenger" className="card mx-auto max-w-lg space-y-3">
        <Field label="Madam / Staff name *" error={errors.name}>
          <input name="name" className="field" defaultValue={passenger?.name} />
        </Field>
        <Field label="Company *" error={errors.company}>
          <input name="company" className="field" list="companies" defaultValue={passenger?.company ?? 'Fusion Company'} />
        </Field>
        <datalist id="companies">{companies.map((c) => <option key={c} value={c} />)}</datalist>
        <Field label="Phone" error={errors.phone}>
          <input name="phone" type="tel" className="field" defaultValue={passenger?.phone} />
        </Field>
        <Field label="Pickup address"><input name="pickupAddress" className="field" defaultValue={passenger?.pickupAddress} /></Field>
        <Field label="Drop address"><input name="dropAddress" className="field" defaultValue={passenger?.dropAddress} /></Field>
        <Field label="Usual timing"><input name="usualTiming" className="field" defaultValue={passenger?.usualTiming} /></Field>
        <Field label="Billing">
          <select name="kind" className="field" defaultValue={billing?.kind ?? 'PerTrip'}>
            <option value="PerTrip">Per trip</option>
            <option value="MonthlyPackage">Monthly package</option>
          </select>
        </Field>
        <Field label="Amount (Rs.) *" error={errors.amount}>
          <input name="amount" inputMode="numeric" className="field"
            defaultValue={billing?.kind === 'PerTrip' ? billing.rateRs : billing?.amountRs} />
        </Field>
        <div className="flex gap-2">
          <Button type="submit" className="flex-1">Save</Button>
          <Button variant="secondary" className="flex-1" onClick={onCancel}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
