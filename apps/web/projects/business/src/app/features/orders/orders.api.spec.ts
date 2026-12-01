import { receivedPct } from './orders.api';

describe('receivedPct', () => {
  it('returns 0 when nothing ordered or received', () => {
    expect(receivedPct([])).toBe(0);
    expect(receivedPct([{ quantity: '10.00', received_quantity: '0.00' }])).toBe(0);
  });

  it('weights by quantity across items (CA-4)', () => {
    expect(receivedPct([{ quantity: '100.00', received_quantity: '60.00' }, { quantity: '10.00', received_quantity: '10.00' }])).toBe(64);
  });

  it('reaches 100 when everything arrived (CA-5)', () => {
    expect(receivedPct([{ quantity: '5.00', received_quantity: '5.00' }])).toBe(100);
  });
});
