import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL, CLIENT_APP } from 'ui';
import { ProfilePage } from './profile-page';

const PROFILE = {
  id: 1, name: 'Blancos del Centro', legal_name: 'Blancos SA', rfc: 'BDC160404TT1', email: 'v@b.mx', phone: '4771234567',
  city: null, address: 'Calle 1', description: null, categories: [{ value: 'cleaning', label: 'Limpieza' }], link: null,
};
const tick = () => new Promise((r) => setTimeout(r, 0));

/** Spec 034: perfil del proveedor en modo lectura con botón Editar. */
describe('ProfilePage read mode (spec 034)', () => {
  function setup() {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' }, { provide: CLIENT_APP, useValue: 'web' }] });
    const f = TestBed.createComponent(ProfilePage);
    f.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.match((r) => r.url.endsWith('/supplier/profile')).forEach((r) => r.flush({ data: PROFILE }));
    http.match((r) => r.url.endsWith('/supplier-categories')).forEach((r) => r.flush({ data: [{ value: 'cleaning', label: 'Limpieza' }] }));
    return { f, http, root: f.nativeElement as HTMLElement };
  }
  const click = (root: HTMLElement, label: string) =>
    [...root.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === label)!.click();

  it('CA-1, CA-2 y CA-3 shows text, "Sin registrar" for empty values, and an Editar button', async () => {
    const { f, root } = setup();
    await tick();
    f.detectChanges();
    expect(root.querySelectorAll('input, textarea')).toHaveLength(0);
    const text = root.textContent ?? '';
    for (const expected of ['Blancos del Centro', 'BDC160404TT1', 'v@b.mx', '4771234567', 'Limpieza', 'Sin registrar', 'Editar']) {
      expect(text).toContain(expected);
    }
  });

  it('CA-4 y CA-5 Editar opens the form and Cancelar discards what was typed', async () => {
    const { f, root } = setup();
    await tick();
    f.detectChanges();
    click(root, 'Editar');
    f.detectChanges();
    const name = root.querySelector<HTMLInputElement>('#name')!;
    expect(name.value).toBe('Blancos del Centro');
    name.value = 'Otro nombre';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    click(root, 'Cancelar');
    f.detectChanges();
    expect(root.querySelectorAll('input, textarea')).toHaveLength(0);
    expect(root.textContent).toContain('Blancos del Centro');
    expect(root.textContent).not.toContain('Otro nombre');
  });

  it('CA-6 saving returns to read mode with the new data', async () => {
    const { f, http, root } = setup();
    await tick();
    f.detectChanges();
    click(root, 'Editar');
    f.detectChanges();
    const name = root.querySelector<HTMLInputElement>('#name')!;
    name.value = 'Blancos Nuevo';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    root.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    f.detectChanges();
    const put = http.expectOne((r) => r.method === 'PUT' && r.url.endsWith('/supplier/profile'));
    expect(put.request.body.name).toBe('Blancos Nuevo');
    put.flush({ data: {} });
    await tick();
    f.detectChanges();
    await tick();
    http.match((r) => r.method === 'GET' && r.url.endsWith('/supplier/profile')).forEach((r) => r.flush({ data: { ...PROFILE, name: 'Blancos Nuevo' } }));
    await tick();
    f.detectChanges();
    expect(root.querySelectorAll('input, textarea')).toHaveLength(0);
    expect(root.textContent).toContain('Blancos Nuevo');
  });
});
