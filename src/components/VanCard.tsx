import { Bus, Camera, Pencil, Phone } from 'lucide-react';
import { ChangeEvent, FormEvent, useState } from 'react';
import { useCollection } from '../data/useCollection';
import { VanProfile } from '../domain/types';
import { isValidPhone } from '../domain/validation';
import { useToast } from '../shell/Toast';
import Button from './Button';
import { Field, formText } from './Field';

/** Shrinks a camera photo so storage and backup files stay small. */
async function toSmallJpeg(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function VanCard() {
  const { rows, loading, save } = useCollection('profile');
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [photo, setPhoto] = useState<string>();
  const [error, setError] = useState('');
  const van: VanProfile = rows[0] ?? { id: 'main', vehicleNumber: '', driverName: '', driverPhone: '' };

  const open = () => {
    setPhoto(van.photo);
    setError('');
    setEditing(true);
  };

  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setPhoto(await toSmallJpeg(file));
      setError('');
    } catch {
      setError('Could not read this photo. Try another one.');
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const driverPhone = formText(form, 'driverPhone');
    if (!isValidPhone(driverPhone)) return setError('Mobile: use digits, +, - or space only');
    const saved = await save({
      id: 'main',
      vehicleNumber: formText(form, 'vehicleNumber').toUpperCase(),
      driverName: formText(form, 'driverName'),
      driverPhone,
      photo,
    });
    if (saved) {
      toast.success('Saved');
      setEditing(false);
    }
  };

  if (loading) return null;

  return (
    <>
      <article className="card overflow-hidden !p-0">
        {van.photo ? (
          <img src={van.photo} alt="Eeco van" className="aspect-[2/1] w-full object-cover" />
        ) : (
          <div className="flex aspect-[3/1] w-full items-center justify-center bg-warm-200 dark:bg-warm-800">
            <Bus className="h-16 w-16 opacity-50" aria-hidden />
          </div>
        )}
        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-warm-500 dark:text-warm-400">Vehicle number</p>
              <p className="text-xl font-bold tracking-wider">{van.vehicleNumber || 'Not added'}</p>
            </div>
            <Button variant="secondary" aria-label="Edit van and driver" onClick={open}>
              <Pencil className="h-4 w-4" aria-hidden /> Edit
            </Button>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-warm-200 pt-3 dark:border-warm-800">
            <div>
              <p className="text-xs text-warm-500 dark:text-warm-400">Driver</p>
              <p className="font-semibold">{van.driverName || 'Not added'}</p>
            </div>
            {van.driverPhone && (
              <a className="btn-secondary" href={`tel:${van.driverPhone.replace(/[^0-9+]/g, '')}`}>
                <Phone className="h-4 w-4" aria-hidden /> {van.driverPhone}
              </a>
            )}
          </div>
        </div>
      </article>
      {editing && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4">
          <form onSubmit={submit} noValidate role="dialog" aria-label="Van and driver" className="card mx-auto max-w-lg space-y-3">
            {photo && <img src={photo} alt="Selected" className="aspect-video w-full rounded-xl object-cover" />}
            <label className="btn-secondary w-full cursor-pointer">
              <Camera className="h-4 w-4" aria-hidden /> {photo ? 'Change Eeco photo' : 'Add Eeco photo'}
              <input type="file" accept="image/*" className="sr-only" onChange={pick} />
            </label>
            <Field label="Vehicle number">
              <input name="vehicleNumber" className="field uppercase" defaultValue={van.vehicleNumber} placeholder="RJ 27 AB 1234" />
            </Field>
            <Field label="Driver name"><input name="driverName" className="field" defaultValue={van.driverName} /></Field>
            <Field label="Driver mobile">
              <input name="driverPhone" type="tel" className="field" defaultValue={van.driverPhone} />
            </Field>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <div className="flex gap-2">
              <Button type="submit" className="flex-1">Save</Button>
              <Button variant="secondary" className="flex-1" onClick={() => setEditing(false)}>Cancel</Button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
