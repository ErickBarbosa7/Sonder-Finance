import { QuoteCard } from './sourcing.api';

/** Spec 013: datos derivados para el bloque "¿A quién le compro?" y las barras. Sin cambios de API. */

export interface Verdict {
  kind: 'single' | 'open' | 'awarded';
  /** Primera línea, siempre presente. */
  headline: string;
  /** Líneas de apoyo (diferencia vs siguiente, entrega, más rápida, motivo). */
  details: string[];
}

export interface Bar {
  quotationId: number;
  supplier: string;
  total: number;
  days: number;
  /** 0–100, relativo al máximo entre totales y estimado. */
  totalPct: number;
  daysPct: number;
  cheapest: boolean;
  fastest: boolean;
  /** Monto por encima del estimado, o 0. */
  overEstimate: number;
}

const fmt = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
export const money = (n: number) => fmt.format(n);
const days = (d: number) => (d === 0 ? 'entrega inmediata' : `${d} ${d === 1 ? 'día' : 'días'}`);
const names = (qs: QuoteCard[]) => (qs.length === 1 ? qs[0]!.supplier.name : `${qs.slice(0, -1).map((q) => q.supplier.name).join(', ')} y ${qs.at(-1)!.supplier.name}`);

/** Considera solo cotizaciones vigentes (no descartadas) para comparar, salvo cuando ya se adjudicó. */
function ranked(quotes: QuoteCard[]): QuoteCard[] {
  return [...quotes].sort((a, b) => +a.total - +b.total || a.delivery_days - b.delivery_days);
}

export function buildVerdict(quotes: QuoteCard[], awardReason: string | null): Verdict | null {
  if (quotes.length === 0) return null;
  const list = ranked(quotes);
  const best = +list[0]!.total;
  const cheapest = list.filter((q) => +q.total === best);

  const selected = quotes.find((q) => q.status === 'selected');
  if (selected) {
    const extra = +selected.total - best;
    const details: string[] = [`${money(+selected.total)} · ${days(selected.delivery_days)} · ${selected.payment_terms}`];
    if (extra > 0) details.push(`Pagando ${money(extra)} más que la opción más barata (${names(cheapest)}).`);
    if (awardReason) details.push(`Motivo: “${awardReason}”`);
    return { kind: 'awarded', headline: `Elegiste a ${selected.supplier.name}`, details };
  }

  if (list.length === 1) {
    const q = list[0]!;
    return { kind: 'single', headline: `Solo ${q.supplier.name} cotizó: ${money(+q.total)}`, details: [`${days(q.delivery_days)} · ${q.payment_terms}`] };
  }

  const details: string[] = [];
  const headline = cheapest.length > 1
    ? `Empatan ${names(cheapest)} como las más baratas: ${money(best)}`
    : `${cheapest[0]!.supplier.name} es la más barata: ${money(best)}`;

  const next = list.find((q) => +q.total > best);
  if (next) {
    const diff = +next.total - best;
    details.push(`${money(diff)} menos (${Math.round((diff / +next.total) * 1000) / 10}%) que la siguiente, ${next.supplier.name}.`);
  }
  if (cheapest.length === 1) details.push(`Entrega en ${days(cheapest[0]!.delivery_days)}.`);

  const minDays = Math.min(...list.map((q) => q.delivery_days));
  const fastest = list.filter((q) => q.delivery_days === minDays);
  if (!fastest.some((q) => +q.total === best)) {
    const f = fastest[0]!;
    const who = fastest.length > 1 ? `Empatan ${names(fastest)} entregando más rápido` : `${f.supplier.name} entrega más rápido`;
    details.push(`${who}: ${days(f.delivery_days)}, por ${money(+f.total - best)} más.`);
  }

  return { kind: 'open', headline, details };
}

export function buildBars(quotes: QuoteCard[], estimated: number): Bar[] {
  const list = ranked(quotes);
  if (list.length === 0) return [];
  const best = +list[0]!.total;
  const maxTotal = Math.max(...list.map((q) => +q.total), estimated || 0);
  const maxDays = Math.max(...list.map((q) => q.delivery_days), 1);
  const minDays = Math.min(...list.map((q) => q.delivery_days));
  return list.map((q) => ({
    quotationId: q.quotation_id,
    supplier: q.supplier.name,
    total: +q.total,
    days: q.delivery_days,
    totalPct: maxTotal ? (+q.total / maxTotal) * 100 : 0,
    daysPct: Math.max((q.delivery_days / maxDays) * 100, 4),
    cheapest: +q.total === best,
    fastest: list.length > 1 && q.delivery_days === minDays,
    overEstimate: estimated > 0 ? Math.max(+q.total - estimated, 0) : 0,
  }));
}

/** Posición (0–100) de la línea del estimado en la escala de las barras. */
export function estimatePct(quotes: QuoteCard[], estimated: number): number | null {
  if (!estimated || quotes.length === 0) return null;
  const max = Math.max(...quotes.map((q) => +q.total), estimated);
  return (estimated / max) * 100;
}

/** CA-6: diferencia contra el mejor precio unitario de la fila. */
export function diffVsBest(prices: Record<string, { unit_price: string } | null>, quotationId: number): number {
  const values = Object.values(prices).filter((p): p is { unit_price: string } => !!p).map((p) => +p.unit_price);
  const mine = prices[quotationId];
  if (!mine || values.length === 0) return 0;
  return +mine.unit_price - Math.min(...values);
}
