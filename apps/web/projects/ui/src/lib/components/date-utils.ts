/** Utilidades de fecha para el selector. Las fechas viajan como 'YYYY-MM-DD' en hora local (spec 049 · RN-1, RN-4). */
export interface YMD { y: number; m: number; d: number }

const pad = (n: number) => String(n).padStart(2, '0');

export const toKey = ({ y, m, d }: YMD): string => `${y}-${pad(m + 1)}-${pad(d)}`;

export function fromKey(key: string | null | undefined): YMD | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key ?? '');
  if (!match) return null;
  const parsed = { y: +match[1]!, m: +match[2]! - 1, d: +match[3]! };
  return toKey(addDays(parsed, 0)) === key ? parsed : null;
}

export function todayKey(now = new Date()): string {
  return toKey({ y: now.getFullYear(), m: now.getMonth(), d: now.getDate() });
}

/** Suma días (negativos permitidos) sin desfase por zona horaria. */
export function addDays(date: YMD, days: number): YMD {
  const next = new Date(date.y, date.m, date.d + days);
  return { y: next.getFullYear(), m: next.getMonth(), d: next.getDate() };
}

export function addMonths(date: YMD, months: number): YMD {
  const target = new Date(date.y, date.m + months, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return { y: target.getFullYear(), m: target.getMonth(), d: Math.min(date.d, last) };
}

/** Lunes = 0 … domingo = 6. */
export function weekdayIndex(date: YMD): number {
  return (new Date(date.y, date.m, date.d).getDay() + 6) % 7;
}

/** 42 celdas (6 semanas) que empiezan en lunes y cubren el mes de `anchor`. */
export function monthGrid(anchor: YMD): YMD[] {
  const first = { y: anchor.y, m: anchor.m, d: 1 };
  const start = addDays(first, -weekdayIndex(first));
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function isOutOfRange(key: string, min: string | null, max: string | null): boolean {
  return (!!min && key < min) || (!!max && key > max);
}

/** Acerca una fecha al rango permitido. */
export function clampKey(key: string, min: string | null, max: string | null): string {
  if (min && key < min) return min;
  if (max && key > max) return max;
  return key;
}
