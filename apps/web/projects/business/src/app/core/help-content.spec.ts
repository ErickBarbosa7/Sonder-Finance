import { BUSINESS_HELP } from './help-content';
import { SUPPLIERS_HELP } from '../../../../suppliers/src/app/core/help-content';

describe('help content (spec 014 · CA-1, CA-4)', () => {
  const all = { ...prefix('business', BUSINESS_HELP), ...prefix('suppliers', SUPPLIERS_HELP) };

  it('covers every main screen', () => {
    for (const k of ['home', 'requests', 'approvals', 'rfqs', 'comparison', 'orders', 'receipts', 'suppliers']) expect(BUSINESS_HELP[k]).toBeDefined();
    for (const k of ['home', 'rfqs', 'quote', 'orders']) expect(SUPPLIERS_HELP[k]).toBeDefined();
  });

  it('has 3 to 5 plain steps and a next action, without RFQ', () => {
    for (const [key, t] of Object.entries(all)) {
      expect(t.steps.length, key).toBeGreaterThanOrEqual(3);
      expect(t.steps.length, key).toBeLessThanOrEqual(5);
      expect(t.next.length, key).toBeGreaterThan(0);
      expect(JSON.stringify(t), key).not.toContain('RFQ');
    }
  });
});

function prefix<T>(p: string, o: Record<string, T>): Record<string, T> {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [`${p}.${k}`, v]));
}
