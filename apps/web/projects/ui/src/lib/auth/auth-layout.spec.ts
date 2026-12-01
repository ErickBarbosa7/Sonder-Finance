import { TestBed } from '@angular/core/testing';
import { SdAuthLayout } from './auth-layout';

describe('SdAuthLayout panel identity', () => {
  function render(product: string): string {
    const f = TestBed.createComponent(SdAuthLayout);
    f.componentRef.setInput('product', product);
    f.detectChanges();
    return f.nativeElement.textContent;
  }

  it('says "Panel de Proveedores" for suppliers', () => {
    expect(render('Suppliers')).toContain('Panel de Proveedores');
  });
  it('says "Panel de Empresas" for business', () => {
    expect(render('Business')).toContain('Panel de Empresas');
  });
});
