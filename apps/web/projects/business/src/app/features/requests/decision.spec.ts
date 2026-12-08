import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthStore, ToastService } from 'ui';
import { DecisionController } from './decision';
import { PurchaseRequest, RequestsApi } from './requests.api';

const req = { id: 7, folio: 'SOL-00007' } as PurchaseRequest;

function setup(canBuy: boolean) {
  const success = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      DecisionController,
      { provide: RequestsApi, useValue: { approve: () => of({ data: req }) } },
      { provide: ToastService, useValue: { success, error: vi.fn() } },
      { provide: AuthStore, useValue: { hasAnyRole: () => canBuy } },
    ],
  });
  return { d: TestBed.inject(DecisionController), success };
}

describe('DecisionController · siguiente paso (spec 073)', () => {
  it('CA-1 ofrece "Pedir cotizaciones" a quien puede comprar', async () => {
    const { d, success } = setup(true);
    await d.approve(req);
    expect(success).toHaveBeenCalledWith(expect.stringContaining('SOL-00007'), { label: 'Pedir cotizaciones', link: ['/solicitudes', 7], queryParams: { cotizar: 1 } });
  });

  it('CA-2 desde el detalle no trae botón', async () => {
    const { d, success } = setup(true);
    await d.approve(req, false);
    expect(success).toHaveBeenCalledWith(expect.any(String), undefined);
  });

  it('CA-3 sin rol de compra no trae botón', async () => {
    const { d, success } = setup(false);
    await d.approve(req);
    expect(success).toHaveBeenCalledWith(expect.any(String), undefined);
  });
});
