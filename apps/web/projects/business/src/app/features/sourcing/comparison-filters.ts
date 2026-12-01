import { QuoteCard } from './sourcing.api';

export type QuoteFilter = 'all' | 'best_price' | 'fastest' | 'selected' | 'discarded';

/** Whether a quotation passes the given pill filter (spec 008 · CA-2). */
export function matchesFilter(q: QuoteCard, f: QuoteFilter): boolean {
  switch (f) {
    case 'all': return true;
    case 'best_price': return q.badges.includes('best_price');
    case 'fastest': return q.badges.includes('fastest');
    default: return q.status === f;
  }
}

/** Filters by pill and supplier name. Never mutates or recalculates the quotations. */
export function filterQuotes(quotes: QuoteCard[], f: QuoteFilter, query: string): QuoteCard[] {
  const term = query.trim().toLocaleLowerCase('es-MX');
  return quotes.filter((q) => matchesFilter(q, f) && (!term || q.supplier.name.toLocaleLowerCase('es-MX').includes(term)));
}

/** Counter per filter, computed over the full list. */
export function countByFilter(quotes: QuoteCard[]): Record<QuoteFilter, number> {
  const keys: QuoteFilter[] = ['all', 'best_price', 'fastest', 'selected', 'discarded'];
  return Object.fromEntries(keys.map((k) => [k, quotes.filter((q) => matchesFilter(q, k)).length])) as Record<QuoteFilter, number>;
}

export function initials(name: string): string {
  const stop = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e']);
  return name.split(/\s+/).filter((w) => w && !stop.has(w.toLowerCase())).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}
