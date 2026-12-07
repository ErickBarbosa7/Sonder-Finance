import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_URL, CLIENT_APP } from 'ui';
import { DirectOrderModal } from './direct-order-modal';

const ITEMS = [{ id: 7, description: 'Cemento', quantity: '100', unit: 'saco', estimated_unit_price: null }];

async function setup() {
  // jsdom no implementa <dialog>.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) { this.removeAttribute('open'); };
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' }, { provide: CLIENT_APP, useValue: 'web' }] });
  const f = TestBed.createComponent(DirectOrderModal);
  f.componentRef.setInput('requestId', 1);
  f.componentRef.setInput('requestFolio', 'SOL-00001');
  f.componentRef.setInput('items', ITEMS);
  f.componentRef.setInput('open', true);
  f.detectChanges();
  const http = TestBed.inject(HttpTestingController);
  await new Promise((r) => setTimeout(r));
  http.match((r) => r.url === '/api/suppliers').forEach((r) => r.flush({ data: [] })); // sin proveedores activos
  await new Promise((r) => setTimeout(r));
  f.detectChanges();
  return { f, http, root: f.nativeElement as HTMLElement };
}

const buttons = (root: HTMLElement) => [...root.querySelectorAll('button')];
const byText = (root: HTMLElement, t: string) => buttons(root).find((b) => b.textContent?.includes(t));

describe('DirectOrderModal (spec 046)', () => {
  it('CA-1: without suppliers it offers to register one and to save a draft', async () => {
    const { root } = await setup();
    expect(root.textContent).toContain('Aún no tienes proveedores');
    expect(byText(root, 'Registrar proveedor')).toBeTruthy();
    expect(byText(root, 'Guardar borrador')).toBeTruthy();
  });

  it('CA-7: issuing without a supplier is refused and nothing is sent', async () => {
    const { f, http, root } = await setup();
    const component = f.componentInstance as unknown as { setPrice(id: number, v: number): void };
    component.setPrice(7, 200);
    byText(root, 'Emitir orden de compra')!.click();
    f.detectChanges();
    expect(root.textContent).toContain('Elige un proveedor para emitir la orden.');
    http.expectNone('/api/purchase-orders');
    http.expectNone('/api/purchase-orders/draft');
  });

  it('CA-4: saving a draft works without a supplier', async () => {
    const { f, http, root } = await setup();
    (f.componentInstance as unknown as { setPrice(id: number, v: number): void }).setPrice(7, 200);
    byText(root, 'Guardar borrador')!.click();
    const req = http.expectOne('/api/purchase-orders/draft');
    expect(req.request.body.supplier_id).toBeNull();
    expect(req.request.body.items).toEqual([{ purchase_request_item_id: 7, unit_price: 200 }]);
  });

  it('emits saved after saving a draft so the caller can reload', async () => {
    const { f, http, root } = await setup();
    const saved = vi.fn();
    f.componentInstance.saved.subscribe(saved);
    (f.componentInstance as unknown as { setPrice(id: number, v: number): void }).setPrice(7, 200);
    byText(root, 'Guardar borrador')!.click();
    http.expectOne('/api/purchase-orders/draft').flush({ data: { id: 5, folio: null, status: 'draft' } });
    await new Promise((r) => setTimeout(r));
    expect(saved).toHaveBeenCalledWith(expect.objectContaining({ id: 5 }));
  });

  it('editing a draft and issuing it updates, issues and emits the issued order', async () => {
    const { f, http, root } = await setup();
    const draft = { id: 5, folio: null, status: 'draft', supplier: { id: 3, name: 'Aceros' }, tax_rate: '16', delivery_days: null, payment_terms: 'Contado',
      items: [{ purchase_request_item_id: 7, unit_price: '150' }] };
    f.componentRef.setInput('draft', draft);
    f.componentRef.setInput('open', false);
    f.detectChanges();
    f.componentRef.setInput('open', true);
    f.detectChanges();
    await new Promise((r) => setTimeout(r));
    http.match((r) => r.url === '/api/suppliers').forEach((r) => r.flush({ data: [{ id: 3, name: 'Aceros', city: null, link: { status: 'active' } }] }));
    f.detectChanges();
    const saved = vi.fn();
    f.componentInstance.saved.subscribe(saved);
    byText(root, 'Emitir orden de compra')!.click();
    const patch = http.expectOne('/api/purchase-orders/5');
    expect(patch.request.method).toBe('PATCH');
    patch.flush({ data: draft });
    await new Promise((r) => setTimeout(r));
    http.expectOne('/api/purchase-orders/5/issue').flush({ data: { id: 5, folio: 'OC-00001', status: 'issued' } });
    await new Promise((r) => setTimeout(r));
    expect(saved).toHaveBeenCalledWith(expect.objectContaining({ folio: 'OC-00001', status: 'issued' }));
  });
});
