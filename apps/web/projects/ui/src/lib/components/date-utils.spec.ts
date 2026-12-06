import { addDays, addMonths, clampKey, fromKey, isOutOfRange, monthGrid, toKey, weekdayIndex } from './date-utils';

describe('date-utils (spec 049 · RN-1, RN-4)', () => {
  it('parses and formats YYYY-MM-DD without timezone drift', () => {
    expect(fromKey('2026-12-06')).toEqual({ y: 2026, m: 11, d: 6 });
    expect(toKey({ y: 2026, m: 0, d: 5 })).toBe('2026-01-05');
  });
  it('rejects invalid keys', () => {
    for (const bad of ['', null, '2026-13-01', '2026-02-30', '6/12/2026']) expect(fromKey(bad)).toBeNull();
  });
  it('adds days and months across boundaries and clamps day-of-month', () => {
    expect(toKey(addDays({ y: 2026, m: 11, d: 31 }, 1))).toBe('2027-01-01');
    expect(toKey(addMonths({ y: 2026, m: 0, d: 31 }, 1))).toBe('2026-02-28');
  });
  it('builds a 42-cell grid that starts on Monday and contains the month', () => {
    const grid = monthGrid({ y: 2026, m: 11, d: 1 });
    expect(grid).toHaveLength(42);
    expect(weekdayIndex(grid[0]!)).toBe(0);
    expect(grid.filter((c) => c.m === 11)).toHaveLength(31);
  });
  it('applies min/max (CA-3)', () => {
    expect(isOutOfRange('2026-12-05', '2026-12-06', null)).toBe(true);
    expect(isOutOfRange('2026-12-06', '2026-12-06', '2026-12-10')).toBe(false);
    expect(isOutOfRange('2026-12-11', null, '2026-12-10')).toBe(true);
    expect(clampKey('2026-12-01', '2026-12-06', null)).toBe('2026-12-06');
  });
});
