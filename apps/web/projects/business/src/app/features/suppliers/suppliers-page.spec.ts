import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_URL, CLIENT_APP, LiveUpdates } from 'ui';
import { SuppliersPage } from './suppliers-page';

const tick = () => new Promise((r) => setTimeout(r, 0));
const request = (id: number) => ({ id, status: 'pending', supplier: { id, name: `Proveedor ${id}` }, message: null, requested_at: '2026-12-06T10:00:00Z' });

/** Spec 062: el contador de Solicitudes sigue a los avisos. */
describe('SuppliersPage requests counter (spec 062)', () => {
  async function setup() {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' }, { provide: CLIENT_APP, useValue: 'web' }] });
    const live = TestBed.inject(LiveUpdates);
    live.ingest([{ kind: 'order_issued', at: '2026-12-06T09:00:00Z' }]); // primera carga: solo fija la marca
    const f = TestBed.createComponent(SuppliersPage);
    f.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    const answer = (requests: unknown[]) => {
      http.match((r) => r.url === '/api/supplier-requests').forEach((r: TestRequest) => r.flush({ data: requests }));
      http.match((r) => r.url === '/api/suppliers' || r.url.startsWith('/api/suppliers?') || r.url.startsWith('/api/directory') || r.url.includes('categories')).forEach((r) => r.flush({ data: [], meta: { total: 0, last_page: 1, current_page: 1, per_page: 20 } }));
    };
    answer([]);
    await tick();
    f.detectChanges();
    const root = f.nativeElement as HTMLElement;
    const tab = () => [...root.querySelectorAll('[role="tab"]')].find((b) => b.textContent?.includes('Solicitudes'))?.textContent?.replace(/\s+/g, ' ').trim();
    return { f, http, live, answer, tab };
  }

  it('CA-1 a connection_requested notice raises the counter without reloading', async () => {
    const { f, live, answer, tab } = await setup();
    expect(tab()).toContain('(0)');

    live.ingest([{ kind: 'connection_requested', at: '2026-12-06T10:00:00Z' }]);
    f.detectChanges();
    answer([request(1)]);
    await tick();
    f.detectChanges();
    expect(tab()).toContain('(1)');
  });

  it('CA-5 an unrelated notice does not reload the requests', async () => {
    const { f, http, live } = await setup();
    live.ingest([{ kind: 'order_issued', at: '2026-12-06T10:00:00Z' }]);
    f.detectChanges();
    expect(http.match((r) => r.url === '/api/supplier-requests')).toHaveLength(0);
  });
});
