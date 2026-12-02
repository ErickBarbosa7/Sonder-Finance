import { SUPPLIER_NAV } from './app-layout';

describe('Supplier shell', () => {
  it('groups the menu into Principal, Relación and Cuenta (CA-1)', () => {
    expect(SUPPLIER_NAV.map((g) => g.title)).toEqual(['Principal', 'Relación', 'Cuenta']);
  });

  it('lists the screens that exist today, including Equipo and Configuración', () => {
    const labels = SUPPLIER_NAV.flatMap((g) => g.items.map((i) => i.label));
    expect(labels).toEqual(['Inicio', 'Cotizaciones', 'Órdenes', 'Clientes', 'Perfil de empresa', 'Equipo', 'Configuración']);
  });

  it('points every entry at a real route', () => {
    const paths = SUPPLIER_NAV.flatMap((g) => g.items.map((i) => i.path));
    expect(paths).toEqual(['/inicio', '/rfqs', '/ordenes', '/clientes', '/perfil', '/equipo', '/configuracion']);
  });
});
