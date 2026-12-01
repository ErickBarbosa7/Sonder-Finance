import { panelName } from './shell';

describe('panel identity', () => {
  it('names the supplier panel "Proveedores" and the company panel "Empresa"', () => {
    expect(panelName('Suppliers')).toBe('Proveedores');
    expect(panelName('Business')).toBe('Empresas');
  });
});
