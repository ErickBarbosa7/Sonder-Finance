import { FormControl } from '@angular/forms';
import { cleanMoney, cleanPersonName, cleanRfc, firstError, joinPersonName, moneyValidator, onlyDigits, personNameValidator, phoneValidator, rfcValidator, splitPersonName, MAX_UNIT_PRICE } from './rules';

const run = (v: (c: FormControl) => unknown, value: string) => v(new FormControl(value));

describe('validation rules (spec 031)', () => {
  it('phone: exactly 10 digits', () => {
    expect(run(phoneValidator, '4771234567')).toBeNull();
    for (const bad of ['477 123 4567', '47712345', '477123456a', '+524771234567']) expect(run(phoneValidator, bad)).not.toBeNull();
    expect(run(phoneValidator, '')).toBeNull();
  });
  it('person name: no digits', () => {
    for (const ok of ['María José', "D'Angelo", 'Ana-Lucía Peña']) expect(run(personNameValidator, ok)).toBeNull();
    for (const bad of ['Marta 2', 'Ana@home']) expect(run(personNameValidator, bad)).not.toBeNull();
  });
  it('rfc: SAT pattern', () => {
    expect(run(rfcValidator, 'BDC160404TT1')).toBeNull();
    expect(run(rfcValidator, 'PELJ700101AB1')).toBeNull();
    expect(run(rfcValidator, 'XX12')).not.toBeNull();
  });
  it('money: > 0, two decimals, below the cap', () => {
    const v = moneyValidator(MAX_UNIT_PRICE);
    expect(run(v, '10.50')).toBeNull();
    for (const bad of ['0', '10.505', '-3', '100000000']) expect(run(v, bad)).not.toBeNull();
  });
  it('cleaners', () => {
    expect(onlyDigits('(477) 123-4567 ext 9', 10)).toBe('4771234567');
    expect(cleanPersonName('Ana 2 López!')).toBe('Ana  López');
    expect(cleanRfc('bdc-160404 tt1')).toBe('BDC160404TT1');
    expect(cleanMoney('1,234.567.8')).toBe('1.23');
    expect(cleanMoney('12.345')).toBe('12.34');
  });
  it('joins and splits first and last names', () => {
    expect(joinPersonName(' Ana ', 'Torres ')).toBe('Ana Torres');
    expect(joinPersonName('Ana', '')).toBe('Ana');
    expect(joinPersonName('', '')).toBe('');
    expect(splitPersonName('Ana Torres')).toEqual({ firstName: 'Ana', lastName: 'Torres' });
    expect(splitPersonName('María José de la Cruz')).toEqual({ firstName: 'María José de la', lastName: 'Cruz' });
    expect(splitPersonName('Ana')).toEqual({ firstName: 'Ana', lastName: '' });
    expect(splitPersonName('')).toEqual({ firstName: '', lastName: '' });
  });
  it('firstError shows only after touch', () => {
    const c = new FormControl('abc', phoneValidator);
    expect(firstError(c)).toBeNull();
    c.markAsTouched();
    expect(firstError(c)).toBe('Escribe 10 dígitos.');
  });
});
