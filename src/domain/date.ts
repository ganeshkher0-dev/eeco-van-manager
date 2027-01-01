import type { ISODate } from './types';

/** Local calendar date. toISOString() is UTC and gives yesterday before 5:30 AM in India. */
export function todayISO(now = new Date()): ISODate {
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${m}-${d}`;
}
