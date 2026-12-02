import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL, AuthStore, CLIENT_APP } from 'ui';
import { CompanyPage } from './company-page';

describe('CompanyPage (spec 028 · CA-1)', () => {
  it('renders labels, card titles, categories and the save button (no partial render)', async () => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' }, { provide: CLIENT_APP, useValue: 'web' }] });
    TestBed.inject(AuthStore).user.set({ id: 1, name: 'Ana', email: 'a@b.mx', type: 'company', companies: [{ id: 1, name: 'Hotel', roles: ['admin'] }], supplier: null } as never);
    const f = TestBed.createComponent(CompanyPage);
    f.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.match((r) => r.url.endsWith('/supplier-categories')).forEach((r) => r.flush({ data: [{ value: 'cleaning', label: 'Limpieza' }] }));
    http.match((r) => r.url.endsWith('/company')).forEach((r) => r.flush({ data: {
      id: 1, name: 'Hotel', legal_name: 'Hotel SA', rfc: 'HBA010101AAA', address: 'Calle 1', city: null, phone: '1',
      directory_visible: false, directory_description: null, directory_categories: [],
    } }));
    await f.whenStable();
    f.detectChanges();
    const text = f.nativeElement.textContent as string;
    for (const expected of ['Datos de la empresa', 'Nombre comercial', 'Razón social', 'Visible para proveedores', '¿Qué compras?', 'Limpieza', 'Descripción', 'Guardar cambios']) {
      expect(text).toContain(expected);
    }
  });
});

describe('CompanyPage phone (spec 031 · CA-1, CA-6)', () => {
  it('blocks saving a phone that is not 10 digits and shows the message', async () => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' }, { provide: CLIENT_APP, useValue: 'web' }] });
    TestBed.inject(AuthStore).user.set({ id: 1, name: 'Ana', email: 'a@b.mx', type: 'company', companies: [{ id: 1, name: 'Hotel', roles: ['admin'] }], supplier: null } as never);
    const f = TestBed.createComponent(CompanyPage);
    f.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.match((r) => r.url.endsWith('/supplier-categories')).forEach((r) => r.flush({ data: [] }));
    http.match((r) => r.url.endsWith('/company')).forEach((r) => r.flush({ data: {
      id: 1, name: 'Hotel', legal_name: 'Hotel SA', rfc: 'HBA010101AAA', address: 'Calle 1', city: null, phone: '1',
      directory_visible: false, directory_description: null, directory_categories: [],
    } }));
    await f.whenStable();
    f.detectChanges();
    const root = f.nativeElement as HTMLElement;
    const phone = root.querySelector<HTMLInputElement>('#phone')!;
    expect(phone.getAttribute('inputmode')).toBe('numeric');
    phone.value = '477-123 abc 4567';
    phone.dispatchEvent(new Event('input', { bubbles: true }));
    expect(phone.value).toBe('4771234567');
    phone.value = '12';
    phone.dispatchEvent(new Event('input', { bubbles: true }));
    f.detectChanges();
    root.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    f.detectChanges();
    expect(root.textContent).toContain('Escribe 10 dígitos.');
    expect(http.match((r) => r.method === 'PUT' || r.method === 'PATCH').length).toBe(0);
  });
});
