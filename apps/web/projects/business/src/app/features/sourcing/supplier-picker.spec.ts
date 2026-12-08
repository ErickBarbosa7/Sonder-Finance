import { categoryCounts, filterSuppliers, normalize } from './supplier-picker';

const papel = { value: 'paper', label: 'Papelería y oficina' };
const comida = { value: 'food', label: 'Alimentos y bebidas' };
const list = [
  { id: 1, name: 'Proveedor Sonder', city: 'León', categories: [comida, papel] },
  { id: 2, name: 'Oficinas del Bajío', city: 'Celaya', categories: [papel] },
  { id: 3, name: 'Abarrotes Ñuñez', city: null, categories: [comida] },
];

describe('supplier picker (spec 068)', () => {
  it('normaliza acentos y mayúsculas', () => {
    expect(normalize('  Papelería ')).toBe('papeleria');
  });

  it('CA-1 busca por nombre, ciudad o categoría sin acentos', () => {
    expect(filterSuppliers(list, 'bajio', null).map((s) => s.id)).toEqual([2]);
    expect(filterSuppliers(list, 'LEON', null).map((s) => s.id)).toEqual([1]);
    expect(filterSuppliers(list, 'papeleria', null).map((s) => s.id)).toEqual([1, 2]);
    expect(filterSuppliers(list, '', null)).toHaveLength(3);
  });

  it('CA-2 filtra por categoría y combina con la búsqueda', () => {
    expect(filterSuppliers(list, '', 'food').map((s) => s.id)).toEqual([1, 3]);
    expect(filterSuppliers(list, 'abarrotes', 'food').map((s) => s.id)).toEqual([3]);
    expect(filterSuppliers(list, 'bajio', 'food')).toEqual([]);
  });

  it('CA-2 cuenta proveedores por categoría, de más a menos', () => {
    expect(categoryCounts(list)).toEqual([
      { value: 'food', label: 'Alimentos y bebidas', count: 2 },
      { value: 'paper', label: 'Papelería y oficina', count: 2 },
    ]);
  });
});
