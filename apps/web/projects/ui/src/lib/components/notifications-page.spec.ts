import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_URL } from '../api/api';
import { CLIENT_APP } from '../auth/auth.store';
import { SdNotificationsPage } from './notifications-page';

const META = { unread: 1, unread_action: 1, current_page: 1, last_page: 1, per_page: 20, total: 1 };
const item = (over = {}) => ({ id: 'a', kind: 'request_submitted', group: 'action', title: 'Solicitud nueva', body: '', path: '/aprobaciones', read: false, at: new Date().toISOString(), ...over });

async function setup(client = 'business') {
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' }, { provide: CLIENT_APP, useValue: client }] });
  const f = TestBed.createComponent(SdNotificationsPage);
  f.detectChanges();
  const http = TestBed.inject(HttpTestingController);
  return { f, http, root: f.nativeElement as HTMLElement };
}
const tick = () => new Promise((r) => setTimeout(r));

describe('SdNotificationsPage (spec 048 · CA-4)', () => {
  it('lists notifications and marks the ones that need action', async () => {
    const { f, http, root } = await setup();
    http.expectOne((r) => r.url === '/api/notifications').flush({ data: [item()], meta: META });
    await tick();
    f.detectChanges();
    expect(root.textContent).toContain('Solicitud nueva');
    expect(root.textContent).toContain('Requieren acción');
  });

  it('asks the API with the chosen group and status, back on page 1', async () => {
    const { f, http } = await setup();
    http.expectOne((r) => r.url === '/api/notifications').flush({ data: [], meta: { ...META, total: 0 } });
    await tick();
    const page = f.componentInstance as unknown as { setGroup(v: string): void; setStatus(v: string): void };
    page.setGroup('action');
    page.setStatus('unread');
    const reqs = http.match((r) => r.url === '/api/notifications');
    const last = reqs[reqs.length - 1];
    expect(last.request.params.get('group')).toBe('action');
    expect(last.request.params.get('status')).toBe('unread');
    expect(last.request.params.get('page')).toBe('1');
  });

  it('shows the empty state when nothing matches (CA-8)', async () => {
    const { f, http, root } = await setup();
    http.expectOne((r) => r.url === '/api/notifications').flush({ data: [], meta: { ...META, total: 0 } });
    await tick();
    f.detectChanges();
    expect(root.textContent).toContain('Sin notificaciones');
  });

  it('uses the supplier endpoint in Suppliers', async () => {
    const { http } = await setup('suppliers');
    http.expectOne((r) => r.url === '/api/supplier/notifications').flush({ data: [], meta: META });
  });
});
