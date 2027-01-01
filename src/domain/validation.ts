import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from './types';

export type FieldErrors = Record<string, string>;

export const isValidName = (v: string) => v.trim().length >= 1;
export const isNonNegative = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
export const isValidPhone = (v: string) => /^[0-9+\- ]*$/.test(v);
export const isValidKmRange = (startKm: number, endKm: number) =>
  isNonNegative(startKm) && isNonNegative(endKm) && endKm >= startKm;
export const isExpenseCategory = (v: string) => (EXPENSE_CATEGORIES as readonly string[]).includes(v);
export const isIncomeCategory = (v: string) => (INCOME_CATEGORIES as readonly string[]).includes(v);
export const isPaymentStatus = (v: string) => ['Paid', 'Partial', 'Pending'].includes(v);
export const isPayMode = (v: string) => ['Cash', 'UPI'].includes(v);

/** Blank input is not a number: Number('') would silently become 0. */
export const parseAmount = (text: string): number => (text.trim() === '' ? NaN : Number(text));

export function validateStudent(input: { name: string; parentPhone: string; monthlyFee: string }): FieldErrors {
  const errors: FieldErrors = {};
  if (!isValidName(input.name)) errors.name = 'Name is required';
  if (!isValidPhone(input.parentPhone)) errors.parentPhone = 'Use digits, +, - or space only';
  const fee = parseAmount(input.monthlyFee);
  if (!isNonNegative(fee) || !Number.isInteger(fee)) errors.monthlyFee = 'Enter fee in whole Rs. (0 or more)';
  return errors;
}

export const isWholeRs = (n: number) => isNonNegative(n) && Number.isInteger(n);

export function validatePassenger(input: { name: string; company: string; phone: string; amount: string }): FieldErrors {
  const errors: FieldErrors = {};
  if (!isValidName(input.name)) errors.name = 'Name is required';
  if (!isValidName(input.company)) errors.company = 'Company is required';
  if (!isValidPhone(input.phone)) errors.phone = 'Use digits, +, - or space only';
  if (!isWholeRs(parseAmount(input.amount))) errors.amount = 'Enter whole Rs. (0 or more)';
  return errors;
}
