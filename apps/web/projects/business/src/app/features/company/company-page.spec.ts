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
