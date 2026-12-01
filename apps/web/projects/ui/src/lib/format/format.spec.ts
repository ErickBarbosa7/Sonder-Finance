import { daysSince, formatMoney, formatRelative } from './format';

describe('format', () => {
  it('formats MXN', () => {
    expect(formatMoney('22000')).toContain('22,000.00');
  });
  it('relative time in Spanish', () => {
    const now = new Date('2026-12-01T12:00:00Z').getTime();
    expect(formatRelative('2026-11-29T12:00:00Z', now)).toBe('anteayer');
    expect(formatRelative('2026-12-01T11:00:00Z', now)).toBe('hace 1 hora');
  });
  it('days since', () => {
    expect(daysSince('2026-11-29T12:00:00Z', new Date('2026-12-01T12:00:00Z').getTime())).toBe(2);
  });
});
