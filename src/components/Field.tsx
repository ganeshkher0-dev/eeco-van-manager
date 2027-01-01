import { ReactNode } from 'react';

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <div className="mt-1">{children}</div>
      {error && <span className="text-red-600">{error}</span>}
    </label>
  );
}

export const formText = (form: FormData, key: string) => String(form.get(key) ?? '').trim();
