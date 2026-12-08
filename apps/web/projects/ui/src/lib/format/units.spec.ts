import { UNITS, quantityStep, unitAllowsDecimals, unitQuantityError } from './units';

describe('units (spec 076)', () => {
  it('CA-2 countable units take whole numbers; measured ones take decimals', () => {
    expect(unitAllowsDecimals('pieza')).toBe(false);
    expect(unitAllowsDecimals('rollo')).toBe(false);
    expect(unitAllowsDecimals('tonelada')).toBe(true);
    expect(quantityStep('caja')).toBe('1');
    expect(quantityStep('kg')).toBe('0.01');
  });
  it('CA-3 explains the error with the item and its unit', () => {
    expect(unitQuantityError('pieza', 4.2, 'Varilla 3/8')).toBe('Varilla 3/8 se cuenta por pieza: escribe un número entero.');
    expect(unitQuantityError('pieza', 4, 'Varilla 3/8')).toBeNull();
    expect(unitQuantityError('metro', 4.2, 'Cable')).toBeNull();
  });
  it('CA-5 keeps old units outside the list working with decimals', () => {
    expect(unitQuantityError('bulto', 4.2, 'Cal')).toBeNull();
  });
  it('lists tonelada and rollo', () => {
    expect(UNITS.map((u) => u.value)).toEqual(expect.arrayContaining(['tonelada', 'rollo']));
  });
});
