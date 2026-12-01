import { Pipe, PipeTransform } from '@angular/core';

const money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2 });
const dateFmt = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const rtf = new Intl.RelativeTimeFormat('es-MX', { numeric: 'auto' });

export function formatMoney(value: string | number | null | undefined): string {
  return money.format(Number(value ?? 0));
}

/** Fechas 'YYYY-MM-DD' se interpretan en hora local (no UTC). */
function parse(value: string): Date {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
}

export function formatDate(value: string, withTime = false): string {
  return (withTime ? dateTimeFmt : dateFmt).format(parse(value));
}

export function formatRelative(value: string, now = Date.now()): string {
  const diff = (parse(value).getTime() - now) / 1000;
  const units: [Intl.RelativeTimeFormatUnit, number][] = [['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [unit, secs] of units) {
    if (Math.abs(diff) >= secs) return rtf.format(Math.round(diff / secs), unit);
  }
  return 'justo ahora';
}

/** Días transcurridos desde una fecha (para "Esperando: 2 días"). */
export function daysSince(value: string, now = Date.now()): number {
  return Math.max(0, Math.floor((now - parse(value).getTime()) / 86400000));
}

@Pipe({ name: 'money' })
export class MoneyPipe implements PipeTransform {
  transform(value: string | number | null | undefined) { return formatMoney(value); }
}

@Pipe({ name: 'sdDate' })
export class SdDatePipe implements PipeTransform {
  transform(value: string | null | undefined, withTime = false) { return value ? formatDate(value, withTime) : '—'; }
}

@Pipe({ name: 'relative' })
export class RelativePipe implements PipeTransform {
  transform(value: string | null | undefined) { return value ? formatRelative(value) : '—'; }
}
