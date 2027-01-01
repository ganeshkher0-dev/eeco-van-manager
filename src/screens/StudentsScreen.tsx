import { Pencil, Phone, Trash2 } from 'lucide-react';
import { FormEvent, useState } from 'react';
import Button from '../components/Button';
import { newId } from '../data/db';
import { useCollection } from '../data/useCollection';
import { todayISO } from '../domain/date';
import { changeFee, monthKey } from '../domain/selectors';
import { Student } from '../domain/types';
import { FieldErrors, validateStudent } from '../domain/validation';
import { useToast } from '../shell/Toast';

const TEXT_FIELDS = [
  ['name', 'Student name *'],
  ['classSection', 'Class / Section'],
  ['schoolName', 'School name'],
  ['parentName', 'Parent name'],
  ['parentPhone', 'Parent phone'],
  ['stopOrAddress', 'Pickup / Drop stop'],
] as const;

export function StudentsScreen() {
  const { rows, loading, save, remove } = useCollection('students');
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Student | 'new' | null>(null);

  const shown = rows
    .filter((s) => s.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));

  const onDelete = async (s: Student) => {
    if (!window.confirm(`Delete student ${s.name}? Attendance history stays but is no longer listed.`)) return;
    if (await remove(s.id)) toast.success('Deleted');
  };

  return (
    <section className="mx-auto w-full max-w-lg space-y-3 px-4 py-4">
      <Button className="w-full" onClick={() => setEditing('new')}>Add student</Button>
      <input className="field" type="search" placeholder="Search by name" aria-label="Search by name"
        value={search} onChange={(e) => setSearch(e.target.value)} />
      {!loading && shown.length === 0 && <p className="card">No students found.</p>}
      {shown.map((s) => (
        <article key={s.id} className="card">
          <p className="font-semibold">{s.name}{!s.active && <span className="ml-2 text-xs opacity-70">(Inactive)</span>}</p>
          <p className="text-sm opacity-70">
            {[s.classSection, s.schoolName, `Rs. ${s.monthlyFeeRs}/month`].filter(Boolean).join(' · ')}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {s.parentPhone && (
              <a className="btn-secondary" href={`tel:${s.parentPhone.replace(/[^0-9+]/g, '')}`}>
                <Phone className="h-4 w-4" aria-hidden /> {s.parentPhone}
              </a>
            )}
            <Button variant="secondary" aria-label={`Edit ${s.name}`} onClick={() => setEditing(s)}>
              <Pencil className="h-4 w-4" aria-hidden />
            </Button>
            <Button variant="secondary" aria-label={`Delete ${s.name}`} onClick={() => onDelete(s)}>
              <Trash2 className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        </article>
      ))}
      {editing && (
        <StudentForm
          student={editing === 'new' ? undefined : editing}
          onCancel={() => setEditing(null)}
          onSave={async (s) => {
            if (await save(s)) {
              toast.success('Saved');
              setEditing(null);
            }
          }}
        />
      )}
    </section>
  );
}

function StudentForm({ student, onSave, onCancel }: {
  student?: Student; onSave: (s: Student) => Promise<void>; onCancel: () => void;
}) {
  const [errors, setErrors] = useState<FieldErrors>({});

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const get = (key: string) => String(form.get(key) ?? '').trim();
    const found = validateStudent({ name: get('name'), parentPhone: get('parentPhone'), monthlyFee: get('monthlyFee') });
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    void onSave({
      id: student?.id ?? newId(),
      createdAt: student?.createdAt ?? todayISO(),
      name: get('name'),
      classSection: get('classSection'),
      schoolName: get('schoolName'),
      parentName: get('parentName'),
      parentPhone: get('parentPhone'),
      stopOrAddress: get('stopOrAddress'),
      monthlyFeeRs: Number(get('monthlyFee')),
      feeHistory: student && changeFee(student, Number(get('monthlyFee')), monthKey(todayISO())),
      joinDate: get('joinDate') || undefined,
      active: form.get('active') === 'on',
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4">
      <form onSubmit={submit} noValidate role="dialog" aria-label={student ? 'Edit student' : 'Add student'}
        className="card mx-auto max-w-lg space-y-3">
        {TEXT_FIELDS.map(([key, label]) => (
          <label key={key} className="block text-sm font-medium">
            {label}
            <input name={key} className="field mt-1" type={key === 'parentPhone' ? 'tel' : 'text'}
              defaultValue={student?.[key] ?? ''} />
            {errors[key] && <span className="text-red-600">{errors[key]}</span>}
          </label>
        ))}
        <label className="block text-sm font-medium">
          Monthly fee (Rs.) *
          <input name="monthlyFee" className="field mt-1" inputMode="numeric" defaultValue={student?.monthlyFeeRs ?? ''} />
          {errors.monthlyFee && <span className="text-red-600">{errors.monthlyFee}</span>}
        </label>
        <label className="block text-sm font-medium">
          Join date
          <input name="joinDate" type="date" className="field mt-1" defaultValue={student?.joinDate ?? todayISO()} />
        </label>
        <label className="flex min-h-[44px] items-center gap-2 text-sm font-medium">
          <input name="active" type="checkbox" defaultChecked={student?.active ?? true} /> Active
        </label>
        <div className="flex gap-2">
          <Button type="submit" className="flex-1">Save</Button>
          <Button variant="secondary" className="flex-1" onClick={onCancel}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
