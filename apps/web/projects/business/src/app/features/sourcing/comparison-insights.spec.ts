import { buildBars, buildVerdict, diffVsBest, estimatePct } from './comparison-insights';
import { QuoteCard } from './sourcing.api';

const q = (id: number, name: string, total: number, days: number, status: QuoteCard['status'] = 'submitted'): QuoteCard => ({
  quotation_id: id, status, supplier: { id, name, city: null }, subtotal: String(total), tax_rate: '0', tax: '0', total: String(total),
  delivery_days: days, payment_terms: 'Contado', valid_until: '2026-12-31', notes: null, submitted_at: '2026-11-30', badges: [],
  diff_vs_best: '0', diff_pct: 0,
});

const lux = q(1, 'Muebles Lux', 18400, 5);
const ofi = q(2, 'Oficenter', 19650, 2);
const mx = q(3, 'Sillas MX', 21300, 7);

describe('comparison verdict (spec 013)', () => {
  it('names the cheapest, the gap to the next and its delivery (CA-1)', () => {
    const v = buildVerdict([mx, ofi, lux], null)!;
    expect(v.kind).toBe('open');
    expect(v.headline).toMatch(/^Muebles Lux es la más barata: \$18,400\.00/);
    expect(v.details[0]).toContain('$1,250.00 menos (6.4%) que la siguiente, Oficenter.');
    expect(v.details[1]).toBe('Entrega en 5 días.');
  });

  it('adds the fastest option when it is not the cheapest (CA-2)', () => {
    expect(buildVerdict([lux, ofi], null)!.details.at(-1)).toBe('Oficenter entrega más rápido: 2 días, por $1,250.00 más.');
    expect(buildVerdict([q(1, 'A', 100, 1), q(2, 'B', 200, 3)], null)!.details.join(' ')).not.toContain('entrega más rápido');
  });

  it('explains the award, the extra paid and the reason (CA-7)', () => {
    const v = buildVerdict([{ ...lux, status: 'discarded' }, { ...ofi, status: 'selected' }], 'La necesitamos el lunes.')!;
    expect(v.headline).toBe('Elegiste a Oficenter');
    expect(v.details).toContain('Pagando $1,250.00 más que la opción más barata (Muebles Lux).');
    expect(v.details).toContain('Motivo: “La necesitamos el lunes.”');
  });

  it('handles a single quotation without comparisons (CA-9)', () => {
    const v = buildVerdict([lux], null)!;
    expect(v.headline).toBe('Solo Muebles Lux cotizó: $18,400.00');
    expect(v.details.join(' ')).not.toContain('menos');
  });

  it('names ties (RN empates)', () => {
    expect(buildVerdict([q(1, 'A', 100, 3), q(2, 'B', 100, 3), q(3, 'C', 150, 3)], null)!.headline).toContain('Empatan A y B');
  });

  it('returns nothing without quotations', () => {
    expect(buildVerdict([], null)).toBeNull();
  });
});

describe('comparison bars (spec 013)', () => {
  it('sorts by total and flags cheapest and fastest (CA-3, CA-5)', () => {
    const bars = buildBars([mx, ofi, lux], 0);
    expect(bars.map((b) => b.supplier)).toEqual(['Muebles Lux', 'Oficenter', 'Sillas MX']);
    expect(bars.filter((b) => b.cheapest).map((b) => b.supplier)).toEqual(['Muebles Lux']);
    expect(bars.filter((b) => b.fastest).map((b) => b.supplier)).toEqual(['Oficenter']);
    expect(bars[2]!.totalPct).toBe(100);
  });

  it('scales against the estimate and reports overruns (CA-4)', () => {
    const bars = buildBars([lux, mx], 20000);
    expect(bars[0]!.overEstimate).toBe(0);
    expect(bars[1]!.overEstimate).toBe(1300);
    expect(estimatePct([lux, mx], 20000)).toBeCloseTo((20000 / 21300) * 100);
    expect(estimatePct([lux], 0)).toBeNull();
  });

  it('computes per-item difference against the best unit price (CA-6)', () => {
    const prices = { 1: { unit_price: '100' }, 2: { unit_price: '120' }, 3: null };
    expect(diffVsBest(prices, 1)).toBe(0);
    expect(diffVsBest(prices, 2)).toBe(20);
    expect(diffVsBest(prices, 3)).toBe(0);
  });
});
