import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_URL, CLIENT_APP } from 'ui';
import { RfqPage } from './rfq-page';
import { noQuoteMessage } from './rfqs.api';

const tick = () => new Promise((r) => setTimeout(r, 0));

const rfq = (over: Record<string, unknown>) => ({
  id: 3, folio: 'RFQ-00003', status: 'open', due_at: '2026-12-01T10:00:00Z', accepting_quotes: false, invite_status: 'viewed',
  company: { id: 1, name: 'Constructora' }, quotation: null, notes: null,
  request: { id: 9, title: 'Cemento', needed_by: '2026-12-20', justification: null, items: [{ id: 1, description: 'Cemento gris', quantity: '100.00', unit: 'saco' }] },
  ...over,
});

/** Spec 060: sin cotización propia y sin poder cotizar no se muestran precios en cero. */
describe('RfqPage without own quotation (spec 060)', () => {
  async function setup(data: ReturnType<typeof rfq>) {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' }, { provide: CLIENT_APP, useValue: 'suppliers' }] });
    const f = TestBed.createComponent(RfqPage);
    f.componentRef.setInput('id', '3');
    f.detectChanges();
    TestBed.inject(HttpTestingController).match((r) => r.url === '/api/supplier/rfqs/3').forEach((r) => r.flush({ data }));
    await tick();
    f.detectChanges();
    // Solo lo visible: los modales cerrados también viven en el DOM.
    const root = (f.nativeElement as HTMLElement).cloneNode(true) as HTMLElement;
    root.querySelectorAll('dialog').forEach((d) => d.remove());
    return root.textContent ?? '';
  }

  it('CA-1/CA-2/CA-5 a closed request with no quotation shows dashes and the reason, not $0.00', async () => {
    const text = await setup(rfq({}));
    expect(text).not.toContain('$0.00');
    expect(text).not.toContain('Subtotal');
    expect(text).toContain(noQuoteMessage({ invite_status: 'viewed', status: 'open' }, 'Constructora'));
  });

  it('CA-3 a declined request says so', async () => {
    const text = await setup(rfq({ invite_status: 'declined' }));
    expect(text).toContain('Declinaste cotizar esta solicitud.');
    expect(text).not.toContain('$0.00');
  });

  it('CA-6 a quoted request keeps showing its prices and totals', async () => {
    const text = await setup(rfq({
      quotation: { id: 5, status: 'submitted', subtotal: '20000.00', tax: '3200.00', total: '23200.00', delivery_days: 3, payment_terms: 'Contado', valid_until: '2026-12-30', notes: null, can_revise: false,
        items: [{ purchase_request_item_id: 1, unit_price: '200.00' }] },
    }));
    expect(text).toContain('Subtotal');
    expect(text).toContain('23,200.00');
    expect(text).not.toContain('Esta solicitud cerró');
  });
});
