import { DECLINE_REASONS, ORDER_FILTERS, isLate, missingQuantity, orderFilterOf, orderMatchesFilter, promisedAt } from './orders.api';

describe('order filters (022 · CA-1)', () => {
  it('puts every status in exactly one of the four filters', () => {
    expect(orderFilterOf({ status: 'issued' })).toBe('nuevas');
    expect(orderFilterOf({ status: 'accepted' })).toBe('en_proceso');
    expect(orderFilterOf({ status: 'in_progress' })).toBe('en_proceso');
    expect(orderFilterOf({ status: 'delivered' })).toBe('entregadas');
    expect(orderFilterOf({ status: 'closed' })).toBe('cerradas');
  });
  it('"todas" matches everything and the labels are the ones in the spec', () => {
    expect(orderMatchesFilter({ status: 'closed' }, 'todas')).toBe(true);
    expect(orderMatchesFilter({ status: 'closed' }, 'nuevas')).toBe(false);
    expect(ORDER_FILTERS.map((f) => f.label)).toEqual(['Todas', 'Nuevas', 'En proceso', 'Entregadas', 'Cerradas']);
  });
});

describe('promised delivery date (022 · CA-1)', () => {
  const order = { created_at: '2026-12-01T10:00:00Z', delivery_days: 5 };
  it('is the issue date plus the delivery days', () => {
    expect(promisedAt(order)!.toISOString().slice(0, 10)).toBe('2026-12-06');
  });
  it('does not promise anything without delivery days', () => {
    expect(promisedAt({ created_at: '2026-12-01T10:00:00Z', delivery_days: null })).toBeNull();
  });
  it('is late only while the order has not been delivered', () => {
    const later = new Date('2026-12-10T00:00:00Z');
    expect(isLate({ ...order, status: 'accepted' }, later)).toBe(true);
    expect(isLate({ ...order, status: 'delivered' }, later)).toBe(false);
    expect(isLate({ ...order, status: 'accepted' }, new Date('2026-12-03T00:00:00Z'))).toBe(false);
  });
});

describe('missing quantity (022 · CA-4)', () => {
  it('shows what is still pending after a partial receipt', () => {
    expect(missingQuantity({ quantity: '100.00', received_quantity: '40.00' })).toBe(60);
    expect(missingQuantity({ quantity: '10.00', received_quantity: '10.00' })).toBe(0);
    expect(missingQuantity({ quantity: '10.00', received_quantity: '12.00' })).toBe(0);
  });
});

describe('orden rechazada por el proveedor (spec 071)', () => {
  it('se lista con las cerradas', () => {
    expect(orderFilterOf({ status: 'declined' })).toBe('cerradas');
  });

  it('ofrece los motivos del API, con "Otro" al final', () => {
    expect(DECLINE_REASONS.map((r) => r.value)).toEqual(['out_of_stock', 'price_changed', 'cannot_meet_date', 'other']);
  });
});
