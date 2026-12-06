import { LIMITS, PERSON_NAME_PATTERN, PHONE_PATTERN, joinPersonName } from 'ui';

/** Reglas de los formularios de crear cuenta (specs 004, 019 y 029). Sin Angular: se prueban solas. */
export const RFC = /^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/i;
export const MAX_CATEGORIES = 6;

export type Errors = Record<string, string>;

export function passwordStrength(p: string): { score: number; label: string } {
  const score = [p.length >= 8, /[a-z]/i.test(p) && /\d/.test(p), p.length >= 12, /[^a-z\d]/i.test(p)].filter(Boolean).length;
  const labels = [
    'Mínimo 8 caracteres, con letras y números.',
    'Muy débil.',
    'Puede mejorar: agrega números o más caracteres.',
    'Buena contraseña.',
    'Excelente contraseña.',
  ];
  return { score, label: labels[p ? score : 0]! };
}

export function accountErrors(v: { firstName: string; lastName: string; email: string; password: string; confirm: string }, prefix: string): Errors {
  const e: Errors = {};
  const firstName = v.firstName.trim();
  const lastName = v.lastName.trim();
  if (!firstName) e[`${prefix}.first_name`] = 'Escribe tu nombre.';
  else if (!PERSON_NAME_PATTERN.test(firstName)) e[`${prefix}.first_name`] = 'Solo letras y espacios.';
  if (!lastName) e[`${prefix}.last_name`] = 'Escribe tu apellido.';
  else if (!PERSON_NAME_PATTERN.test(lastName)) e[`${prefix}.last_name`] = 'Solo letras y espacios.';
  if (firstName && lastName && joinPersonName(firstName, lastName).length > LIMITS.personName) e[`${prefix}.last_name`] = 'El nombre es demasiado largo.';
  if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) e[`${prefix}.email`] = 'Escribe un correo válido.';
  if (v.password.length < 8) e[`${prefix}.password`] = 'La contraseña debe tener al menos 8 caracteres.';
  else if (v.password !== v.confirm) e[`${prefix}.password`] = 'Las contraseñas no coinciden.';
  return e;
}

export function companyErrors(v: { name: string; rfc: string }): Errors {
  const e: Errors = {};
  if (!v.name.trim()) e['company.name'] = 'Escribe el nombre de tu empresa.';
  if (v.rfc.trim() && !RFC.test(v.rfc.trim())) e['company.rfc'] = 'El RFC no tiene un formato válido.';
  return e;
}

export function supplierBusinessErrors(v: { name: string; legal_name: string; rfc: string; email: string; phone: string }): Errors {
  const e: Errors = {};
  if (!v.name.trim()) e['supplier.name'] = 'Escribe el nombre con el que te conocen tus clientes.';
  if (!v.legal_name.trim()) e['supplier.legal_name'] = 'Escribe tu razón social.';
  if (!RFC.test(v.rfc.trim())) e['supplier.rfc'] = 'Escribe un RFC válido (12 o 13 caracteres).';
  if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) e['supplier.email'] = 'Escribe un correo de ventas válido.';
  if (!PHONE_PATTERN.test(v.phone.trim())) e['supplier.phone'] = 'Escribe 10 dígitos.';
  return e;
}

export function categoryErrors(selected: string[]): Errors {
  if (selected.length === 0) return { 'supplier.categories': 'Elige al menos una categoría.' };
  if (selected.length > MAX_CATEGORIES) return { 'supplier.categories': `Elige hasta ${MAX_CATEGORIES} categorías.` };
  return {};
}

/** Paso del formulario al que pertenece el primer error del servidor. */
export function stepOfError(keys: string[], map: Record<string, number>): number {
  const steps = keys.map((k) => Object.entries(map).find(([prefix]) => k.startsWith(prefix))?.[1]).filter((s): s is number => s !== undefined);
  return steps.length ? Math.min(...steps) : 0;
}
