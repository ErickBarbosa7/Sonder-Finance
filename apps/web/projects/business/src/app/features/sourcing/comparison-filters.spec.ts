import { countByFilter, filterQuotes, initials } from './comparison-filters';
import { QuoteCard } from './sourcing.api';

const quote = (id: number, name: string, status: QuoteCard['status'], badges: QuoteCard['badges']): QuoteCard => ({
  quotation_id: id, status, supplier: { id, name, city: null }, subtotal: '100', tax_rate: '16', tax: '16', total: '116',
  delivery_days: 3, payment_terms: 'Contado', valid_until: '2026-12-31', notes: null, submitted_at: '2026-11-30', badges,
  diff_vs_best: '0', diff_pct: 0,
});

const quotes = [
  quote(1, 'Aceros del Centro', 'submitted', ['best_price']),
  quote(2, 'Cementos y Agregados León', 'submitted', ['fastest']),
  quote(3, 'Seguridad Industrial Bajío', 'submitted', []),
];

describe('comparison filters (spec 008 · CA-2)', () => {
  it('counts every filter over the full list', () => {
    expect(countByFilter(quotes)).toEqual({ all: 3, best_price: 1, fastest: 1, selected: 0, discarded: 0 });
  });

  it('filters by badge without altering quotations', () => {
    const result = filterQuotes(quotes, 'fastest', '');
    expect(result.map((q) => q.quotation_id)).toEqual([2]);
    expect(result[0]).toBe(quotes[1]);
  });

  it('searches by supplier name, case insensitive', () => {
    expect(filterQuotes(quotes, 'all', 'cemento').map((q) => q.quotation_id)).toEqual([2]);
    expect(filterQuotes(quotes, 'best_price', 'cemento')).toEqual([]);
  });

  it('filters by awarded status', () => {
    const awarded = [{ ...quotes[0], status: 'selected' as const }, { ...quotes[1], status: 'discarded' as const }];
    expect(countByFilter(awarded)).toMatchObject({ selected: 1, discarded: 1 });
  });

  it('builds supplier initials', () => {
    expect(initials('Aceros del Centro')).toBe('AC');
  });
});
