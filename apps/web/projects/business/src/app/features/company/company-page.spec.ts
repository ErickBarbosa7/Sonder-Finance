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
    for (const expected of ['Datos de la empresa', 'Nombre comercial', 'Razón social', 'Visible para proveedores', '¿Qué compras?', 'Descripción', 'Editar']) {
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
    [...root.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === 'Editar')!.click();
    f.detectChanges();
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

describe('CompanyPage read mode (spec 033)', () => {
  function setup(roles: string[]) {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' }, { provide: CLIENT_APP, useValue: 'web' }] });
    TestBed.inject(AuthStore).user.set({ id: 1, name: 'Ana', email: 'a@b.mx', type: 'company', companies: [{ id: 1, name: 'Hotel', roles }], supplier: null } as never);
    const f = TestBed.createComponent(CompanyPage);
    f.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.match((r) => r.url.endsWith('/supplier-categories')).forEach((r) => r.flush({ data: [{ value: 'cleaning', label: 'Limpieza' }] }));
    http.match((r) => r.url.endsWith('/company')).forEach((r) => r.flush({ data: {
      id: 1, name: 'Hotel Real', legal_name: null, rfc: 'HBA010101AAA', address: 'Calle 1', city: null, phone: '4771234567',
      directory_visible: true, directory_categories: ['cleaning'], directory_description: 'Compramos limpieza.',
    } }));
    return { f, http, root: f.nativeElement as HTMLElement };
  }
  const click = (root: HTMLElement, label: string) =>
    [...root.querySelectorAll<HTMLButtonElement>('button')].filter((b) => b.textContent?.trim() === label)[0]!.click();

  it('CA-1 y CA-2 shows values as text, "Sin registrar" for empty ones, and no inputs', async () => {
    const { f, root } = setup(['admin']);
    await f.whenStable();
    f.detectChanges();
    expect(root.querySelectorAll('input, textarea')).toHaveLength(0);
    const text = root.textContent ?? '';
    for (const expected of ['Hotel Real', 'HBA010101AAA', '4771234567', 'Calle 1', 'Visible para proveedores', 'Limpieza', 'Compramos limpieza.', 'Sin registrar']) {
      expect(text).toContain(expected);
    }
  });

  it('CA-3 only an admin sees Editar', async () => {
    const admin = setup(['admin']);
    await admin.f.whenStable();
    admin.f.detectChanges();
    expect([...admin.root.querySelectorAll('button')].filter((b) => b.textContent?.trim() === 'Editar')).toHaveLength(2);
    TestBed.resetTestingModule();
    const buyer = setup(['buyer']);
    await buyer.f.whenStable();
    buyer.f.detectChanges();
    expect([...buyer.root.querySelectorAll('button')].filter((b) => b.textContent?.trim() === 'Editar')).toHaveLength(0);
    expect(buyer.root.textContent).toContain('Solo un administrador puede cambiar estos datos.');
  });

  it('CA-4 y CA-5 Editar opens the form and Cancelar discards what was typed', async () => {
    const { f, root } = setup(['admin']);
    await f.whenStable();
    f.detectChanges();
    click(root, 'Editar');
    f.detectChanges();
    const name = root.querySelector<HTMLInputElement>('#name')!;
    expect(name.value).toBe('Hotel Real');
    name.value = 'Otro nombre';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    click(root, 'Cancelar');
    f.detectChanges();
    expect(root.querySelectorAll('input, textarea')).toHaveLength(0);
    expect(root.textContent).toContain('Hotel Real');
    expect(root.textContent).not.toContain('Otro nombre');
  });

  it('CA-6 saving returns to read mode with the new data', async () => {
    const { f, http, root } = setup(['admin']);
    await f.whenStable();
    f.detectChanges();
    click(root, 'Editar');
    f.detectChanges();
    const name = root.querySelector<HTMLInputElement>('#name')!;
    name.value = 'Hotel Nuevo';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    root.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    f.detectChanges();
    const put = http.expectOne((r) => r.method === 'PUT' && r.url.endsWith('/company'));
    expect(put.request.body.name).toBe('Hotel Nuevo');
    put.flush({ data: {} });
    const tick = () => new Promise((r) => setTimeout(r, 0));
    await tick();
    f.detectChanges();
    await tick();
    http.match((r) => r.method === 'GET' && r.url.endsWith('/company')).forEach((r) => r.flush({ data: {
      id: 1, name: 'Hotel Nuevo', legal_name: null, rfc: 'HBA010101AAA', address: 'Calle 1', city: null, phone: '4771234567',
      directory_visible: true, directory_categories: ['cleaning'], directory_description: 'Compramos limpieza.',
    } }));
    await tick();
    f.detectChanges();
    expect(root.querySelectorAll('input, textarea')).toHaveLength(0);
    expect(root.textContent).toContain('Hotel Nuevo');
  });
});
