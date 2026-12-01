import { buildSummary } from './quote-summary';

describe('buildSummary (021 · CA-4)', () => {
  it('lists subtotal, IVA, total, delivery, payment and validity in that order', () => {
    const rows = buildSummary({ subtotal: 900, tax: 144, total: 1044, taxRate: 16, deliveryDays: 3, paymentTerms: ' Contado ', validUntil: '2026-12-20' });
    expect(rows.map((r) => r.label)).toEqual(['Subtotal', 'IVA 16%', 'Total con IVA', 'Entrega', 'Pago', 'Vigencia']);
    expect(rows.find((r) => r.label === 'Total con IVA')).toMatchObject({ value: 1044, strong: true });
    expect(rows.find((r) => r.label === 'Pago')?.value).toBe('Contado');
    expect(rows.find((r) => r.label === 'Entrega')?.value).toBe('3 días');
  });
});
