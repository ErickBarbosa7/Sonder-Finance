import { addCustomCategory, customCategories } from './category-input';

const options = [{ value: 'cleaning', label: 'Limpieza' }, { value: 'office', label: 'Papelería y oficina' }];

describe('custom categories (spec 030 · CA-1, CA-2, CA-3)', () => {
  it('adds a category of its own with clean spaces', () => {
    expect(addCustomCategory([], '  Uniformes   de gala ', options)).toEqual({ value: ['Uniformes de gala'], error: null });
  });
  it('uses the list category when the text matches its name or value', () => {
    expect(addCustomCategory([], 'limpieza', options).value).toEqual(['cleaning']);
    expect(addCustomCategory([], 'OFFICE', options).value).toEqual(['office']);
  });
  it('does not repeat categories, ignoring case', () => {
    expect(addCustomCategory(['Uniformes'], 'uniformes', options)).toEqual({ value: ['Uniformes'], error: 'Ya agregaste esa categoría.' });
    expect(addCustomCategory(['cleaning'], 'Limpieza', options).error).toBe('Ya agregaste esa categoría.');
  });
  it('rejects empty, too short, too long and odd texts', () => {
    expect(addCustomCategory([], '   ', options).error).toBe('Escribe al menos 2 letras.');
    expect(addCustomCategory([], 'a', options).error).toBe('Escribe al menos 2 letras.');
    expect(addCustomCategory([], 'x'.repeat(41), options).error).toBe('Usa hasta 40 caracteres.');
    expect(addCustomCategory([], '<b>hola</b>', options).error).toBe('Usa solo letras, números y espacios.');
  });
  it('counts custom categories inside the limit', () => {
    expect(addCustomCategory(['a1', 'b2'], 'Cortinas', options, 2)).toEqual({ value: ['a1', 'b2'], error: 'Elige hasta 2 categorías.' });
    expect(addCustomCategory(['a1'], 'Cortinas', options, 2).value).toEqual(['a1', 'Cortinas']);
  });
  it('tells which selected categories are its own', () => {
    expect(customCategories(['cleaning', 'Cortinas'], options)).toEqual(['Cortinas']);
  });
});
