import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from 'ui';
import { OrdersApi, receivedPct } from './orders.api';

describe('receivedPct', () => {
  it('returns 0 when nothing ordered or received', () => {
    expect(receivedPct([])).toBe(0);
    expect(receivedPct([{ quantity: '10.00', received_quantity: '0.00' }])).toBe(0);
  });

  it('weights by quantity across items (CA-4)', () => {
    expect(receivedPct([{ quantity: '100.00', received_quantity: '60.00' }, { quantity: '10.00', received_quantity: '10.00' }])).toBe(64);
  });

  it('reaches 100 when everything arrived (CA-5)', () => {
    expect(receivedPct([{ quantity: '5.00', received_quantity: '5.00' }])).toBe(100);
  });
});

describe('OrdersApi.reopen (spec 006 · CA-8)', () => {
  it('posts the reason to the reopen endpoint', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: 'http://api.test' }] });
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(OrdersApi).reopen(7, 'Llegó dañado').subscribe();
    const req = http.expectOne('http://api.test/purchase-orders/7/reopen');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ reason: 'Llegó dañado' });
    req.flush({ data: {} });
  });
});
