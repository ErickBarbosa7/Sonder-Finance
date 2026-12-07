import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_URL, CLIENT_APP } from 'ui';
import { OrdersPage } from './orders-page';

const order = (id: number, status: string) => ({ id, folio: `OC-0000${id}`, status, total: '100', created_at: '2026-12-01', supplier: { id: 1, name: 'Aceros' }, purchase_request: { id: 1, folio: 'SOL-1', title: 'Cemento' } });
const tick = () => new Promise((r) => setTimeout(r, 0));

/** Spec 052: Recepciones pide solo lo que tiene mercancía pendiente. */
describe('OrdersPage receiving mode (spec 052)', () => {
  function setup() {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' }, { provide: CLIENT_APP, useValue: 'web' }] });
    const f = TestBed.createComponent(OrdersPage);
    f.componentRef.setInput('receiving', true);
    f.detectChanges();
    return { f, http: TestBed.inject(HttpTestingController), root: f.nativeElement as HTMLElement };
  }

  it('CA-5 asks the API for pending receipts and shows delivered orders first', async () => {
    const { f, http, root } = setup();
    const req = http.expectOne((r) => r.url === '/api/purchase-orders');
    expect(req.request.params.get('pending_receipt')).toBe('1');
    req.flush({ data: [order(1, 'issued'), order(2, 'delivered')], meta: { current_page: 1, last_page: 1, total: 2, per_page: 20 } });
    await tick();
    f.detectChanges();
    const folios = [...root.querySelectorAll('tbody tr td:first-child')].map((c) => c.textContent?.trim());
    expect(folios).toEqual(['OC-00002', 'OC-00001']);
  });

  it('does not filter the general orders list', async () => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' }, { provide: CLIENT_APP, useValue: 'web' }] });
    const f = TestBed.createComponent(OrdersPage);
    f.detectChanges();
    const req = TestBed.inject(HttpTestingController).expectOne((r) => r.url === '/api/purchase-orders');
    expect(req.request.params.has('pending_receipt')).toBe(false);
  });

  it('spec 055 · CA-1, CA-2 lists closed orders in the received view', async () => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' }, { provide: CLIENT_APP, useValue: 'web' }] });
    const f = TestBed.createComponent(OrdersPage);
    f.componentRef.setInput('receiving', true);
    f.componentRef.setInput('vista', 'recibidas');
    f.detectChanges();
    const req = TestBed.inject(HttpTestingController).expectOne((r) => r.url === '/api/purchase-orders');
    expect(req.request.params.get('status')).toBe('closed');
    expect(req.request.params.has('pending_receipt')).toBe(false);
    req.flush({ data: [order(3, 'closed')], meta: { current_page: 1, last_page: 1, total: 1, per_page: 20 } });
    await tick();
    f.detectChanges();
    const root = f.nativeElement as HTMLElement;
    expect(root.textContent).toContain('OC-00003');
    expect(root.textContent).toContain('Pendientes');
    expect(root.textContent).toContain('Recibidas');
  });
});
