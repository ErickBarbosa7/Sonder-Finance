import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_URL, CLIENT_APP, AuthStore } from 'ui';
import { OrderDetailPage } from './order-detail-page';
import { WAITING_FOR_DELIVERY } from './orders.api';

const tick = () => new Promise((r) => setTimeout(r, 0));

const item = (id: number, description: string, quantity: number, received: number) => ({
  id, purchase_request_item_id: id, description, quantity: quantity.toFixed(2), unit: 'saco', unit_price: '200.00', amount: '0.00',
  received_quantity: received.toFixed(2), pending_quantity: (quantity - received).toFixed(2),
});

const order = (status: string, items: ReturnType<typeof item>[]) => ({
  id: 5, folio: 'OC-00005', status, subtotal: '0', tax: '0', total: '0', tax_rate: '16', payment_terms: 'Contado', delivery_days: null, notes: null,
  created_at: '2026-12-01T10:00:00Z', supplier: { id: 1, name: 'Proveedor Sonder' }, purchase_request: { id: 9, folio: 'SOL-00009', title: 'Cemento', needed_by: '2026-12-20' },
  creator: { name: 'Ana' }, items, receipts: [], timeline: [],
});

/** Spec 058: reabrir una orden recibida por completo no puede dejarla sin nada que recibir. */
describe('OrderDetailPage reopen (spec 058)', () => {
  async function setup(data: ReturnType<typeof order>) {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' }, { provide: CLIENT_APP, useValue: 'web' }, { provide: AuthStore, useValue: { hasAnyRole: () => true } }] });
    const f = TestBed.createComponent(OrderDetailPage);
    f.componentRef.setInput('id', '5');
    f.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.match((r) => r.url === '/api/purchase-orders/5').forEach((r) => r.flush({ data }));
    await tick();
    f.detectChanges();
    const root = f.nativeElement as HTMLElement;
    const button = (text: string) => [...root.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.includes(text));
    type Page = { reopen(): Promise<void>; openReopen(): void; setBack(id: number, v: number): void; reason: string; errors: { (): Record<string, string> } };
    return { f, http, root, button, page: f.componentInstance as unknown as Page };
  }

  it('CA-1 closed order: "Reabrir orden" asks for what did not arrive, per item', async () => {
    const { f, root, button, page } = await setup(order('closed', [item(1, 'Cemento', 100, 100), item(2, 'Varilla', 10, 10)]));
    expect(button('Reabrir orden')).toBeTruthy();
    expect(button('Registrar recepción')).toBeUndefined();
    page.openReopen();
    f.detectChanges();
    expect(root.querySelectorAll('input[id^="b"]')).toHaveLength(2);
  });

  it('CA-2 does not send a reopen of a fully received order without quantities', async () => {
    const { f, http, page } = await setup(order('closed', [item(1, 'Cemento', 100, 100)]));
    page.openReopen();
    page.reason = 'Faltaron 3 sacos';
    await page.reopen();
    f.detectChanges();
    http.expectNone('/api/purchase-orders/5/reopen');
    expect(page.errors()['items']).toContain('Indica qué cantidad no llegó');
  });

  it('CA-3 sends the quantity that did not arrive with the reason', async () => {
    const { http, page } = await setup(order('closed', [item(1, 'Cemento', 100, 100)]));
    page.openReopen();
    page.reason = 'Faltaron 3 sacos';
    page.setBack(1, 3);
    const done = page.reopen();
    const req = http.expectOne('/api/purchase-orders/5/reopen');
    expect(req.request.body).toEqual({ reason: 'Faltaron 3 sacos', items: [{ purchase_order_item_id: 1, quantity: 3 }] });
    req.flush({ data: order('accepted', [item(1, 'Cemento', 100, 97)]) });
    await done;
  });

  it('CA-9 delivered order with goods pending offers an active "Registrar recepción"', async () => {
    const { button } = await setup(order('delivered', [item(1, 'Cemento', 100, 97)]));
    expect(button('Registrar recepción')?.disabled).toBe(false);
    expect(button('Corregir recepción')).toBeUndefined();
  });

  it('spec 059 · CA-3 until the supplier delivers, "Registrar recepción" is disabled and says why', async () => {
    for (const status of ['issued', 'accepted', 'in_progress']) {
      TestBed.resetTestingModule();
      const { button, root } = await setup(order(status, [item(1, 'Cemento', 100, 0)]));
      expect(button('Registrar recepción')?.disabled).toBe(true);
      expect(root.textContent).toContain(WAITING_FOR_DELIVERY);
    }
  });

  it('CA-7 open order with nothing pending offers "Corregir recepción", not an empty receipt form', async () => {
    const { button } = await setup(order('accepted', [item(1, 'Cemento', 100, 100)]));
    expect(button('Corregir recepción')).toBeTruthy();
    expect(button('Registrar recepción')).toBeUndefined();
  });
});
