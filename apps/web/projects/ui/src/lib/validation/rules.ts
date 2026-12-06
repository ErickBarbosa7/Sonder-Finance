import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { RFC_PATTERN } from '../suppliers/suppliers.models';

/** Spec 031 · RN-1 a RN-5. Mismas reglas que la API (`app/Rules`). */
export const PHONE_LENGTH = 10;
export const PHONE_PATTERN = /^[0-9]{10}$/;
export const PERSON_NAME_PATTERN = /^[\p{L}][\p{L}\p{M}\s.'’-]*$/u;

/** RN-4: límites de largo, iguales a los de la API. */
export const LIMITS = {
  email: 160,
  personName: 120,
  legalName: 200,
  companyName: 160,
  title: 160,
  address: 255,
  city: 80,
  paymentTerms: 120,
  itemDescription: 200,
  itemNotes: 200,
  unit: 20,
  directoryDescription: 300,
  message: 300,
  comment: 1000,
  justification: 2000,
  search: 100,
  rfc: 13,
} as const;

/** RN-5 */
export const MAX_QUANTITY = 9_999_999;
export const MAX_UNIT_PRICE = 99_999_999;

export const MESSAGES = {
  phone: 'Escribe 10 dígitos.',
  personName: 'Solo letras y espacios.',
  rfc: 'RFC no válido.',
  money: 'Escribe un monto válido, con máximo 2 decimales.',
  maxlength: (n: number) => `Máximo ${n} caracteres.`,
} as const;

export function onlyDigits(value: string, max = Infinity): string {
  return value.replace(/\D/g, '').slice(0, max);
}

export function cleanPersonName(value: string): string {
  return value.replace(/[^\p{L}\p{M}\s.'’-]/gu, '');
}

/** Une nombre y apellido en el `name` único que guarda la API. */
export function joinPersonName(firstName: string, lastName: string): string {
  return [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
}

/** Separa un `name` guardado para editarlo en dos campos. */
export function splitPersonName(fullName: string): { firstName: string; lastName: string } {
  const parts = (fullName ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: '', lastName: '' };
  if (parts.length === 1) return { firstName: parts[0]!, lastName: '' };
  return { firstName: parts.slice(0, -1).join(' '), lastName: parts[parts.length - 1]! };
}

export function cleanRfc(value: string): string {
  return value.toUpperCase().replace(/[^A-ZÑ&0-9]/g, '').slice(0, LIMITS.rfc);
}

/** Solo números con un punto y como máximo `decimals` decimales. */
export function cleanMoney(value: string, decimals = 2): string {
  const normalized = value.replace(/,/g, '.').replace(/[^0-9.]/g, '');
  const [int, ...rest] = normalized.split('.');
  return rest.length ? `${int}.${rest.join('').slice(0, decimals)}` : int;
}

const empty = (v: unknown): boolean => v === null || v === undefined || v === '';

export const phoneValidator: ValidatorFn = (c: AbstractControl): ValidationErrors | null =>
  empty(c.value) || PHONE_PATTERN.test(String(c.value)) ? null : { phone: MESSAGES.phone };

export const personNameValidator: ValidatorFn = (c: AbstractControl): ValidationErrors | null =>
  empty(c.value) || PERSON_NAME_PATTERN.test(String(c.value)) ? null : { personName: MESSAGES.personName };

export const rfcValidator: ValidatorFn = (c: AbstractControl): ValidationErrors | null =>
  empty(c.value) || RFC_PATTERN.test(String(c.value).toUpperCase()) ? null : { rfc: MESSAGES.rfc };

/** Monto > 0, máximo 2 decimales y por debajo de `max`. */
export function moneyValidator(max: number): ValidatorFn {
  return (c) => {
    if (empty(c.value)) return null;
    const s = String(c.value);
    const n = Number(s);
    return /^\d+(\.\d{1,2})?$/.test(s) && n > 0 && n <= max ? null : { money: MESSAGES.money };
  };
}

/** Primer mensaje de error de un control, listo para `<sd-field [error]>`. */
export function firstError(control: AbstractControl | null | undefined): string | null {
  if (!control || !control.errors || !(control.touched || control.dirty)) return null;
  const e = control.errors;
  for (const key of ['phone', 'personName', 'rfc', 'money']) if (typeof e[key] === 'string') return e[key];
  if (e['maxlength']) return MESSAGES.maxlength(e['maxlength'].requiredLength);
  if (e['required']) return 'Este campo es obligatorio.';
  if (e['email']) return 'Escribe un correo válido.';
  return null;
}
