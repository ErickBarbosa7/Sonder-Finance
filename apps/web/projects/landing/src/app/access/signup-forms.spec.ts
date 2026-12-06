import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AccessModal } from './access-modal';
import { AccessRequest } from './access-state';

describe('Create account inside the modal (spec 029 · CA-3, CA-4)', () => {
  let replace: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
    replace = vi.fn();
    Object.defineProperty(window, 'location', { value: { ...window.location, replace }, writable: true });
    TestBed.configureTestingModule({ imports: [AccessModal], providers: [provideHttpClient(), provideHttpClientTesting()] });
  });

  async function open(request: AccessRequest) {
    const f = TestBed.createComponent(AccessModal);
    f.componentRef.setInput('request', request);
    f.detectChanges();
    f.detectChanges();
    TestBed.inject(HttpTestingController).match((r) => r.url.endsWith('/supplier-categories'))
      .forEach((r) => r.flush({ data: [{ value: 'cleaning', label: 'Limpieza' }, { value: 'office', label: 'Papelería y oficina' }] }));
    await f.whenStable();
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const type = async (id: string, value: string) => {
      const input = el.querySelector(`#${id}`) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      f.detectChanges();
    };
    const submit = async () => { el.querySelector('form')!.dispatchEvent(new Event('submit')); f.detectChanges(); await f.whenStable(); f.detectChanges(); };
    return { f, el, type, submit, text: () => el.textContent ?? '' };
  }

  it('CA-3 company: step 1 asks for the name before moving on', async () => {
    const { submit, text } = await open({ view: 'crear', type: 'business' });
    expect(text()).toContain('Paso 1 · Tu empresa');
    await submit();
    expect(text()).toContain('Escribe el nombre de tu empresa.');
  });

  it('CA-3 company: two steps, then goes to Business with the token in the fragment', async () => {
    const { type, submit, text, f } = await open({ view: 'crear', type: 'business' });
    await type('signup-company', 'Hotel Bajío');
    await submit();
    expect(text()).toContain('Paso 2 · Tu cuenta');
    await type('signup-first-name', 'Ana');
    await type('signup-last-name', 'Torres');
    await type('signup-email', 'ana@hotel.mx');
    await type('signup-password', 'secreto123');
    await type('signup-confirm', 'secreto123');
    await submit();
    const req = TestBed.inject(HttpTestingController).expectOne((r) => r.url.endsWith('/company/register'));
    expect(req.request.body.company.name).toBe('Hotel Bajío');
    expect(req.request.body.user.name).toBe('Ana Torres');
    req.flush({ token: 'tok' });
    await f.whenStable();
    expect(replace).toHaveBeenCalledWith('http://localhost:4200/entrar#token=tok&volver=%2Finicio');
  });

  it('CA-3 company: tells a repeated email to sign in instead', async () => {
    const { type, submit, text, f } = await open({ view: 'crear', type: 'business' });
    await type('signup-company', 'Hotel');
    await submit();
    await type('signup-first-name', 'Ana');
    await type('signup-last-name', 'Torres');
    await type('signup-email', 'ana@hotel.mx');
    await type('signup-password', 'secreto123');
    await type('signup-confirm', 'secreto123');
    await submit();
    TestBed.inject(HttpTestingController).expectOne((r) => r.url.endsWith('/company/register'))
      .flush({ errors: { 'user.email': ['Ya existe una cuenta con este correo. Inicia sesión.'] } }, { status: 422, statusText: 'Unprocessable' });
    await f.whenStable();
    f.detectChanges();
    expect(text()).toContain('Ya existe una cuenta con este correo');
    expect(text()).toContain('Entrar a tu cuenta');
  });

  it('CA-4 supplier: three short steps with the categories they sell', async () => {
    const { type, submit, text, f, el } = await open({ view: 'crear', type: 'suppliers' });
    const http = TestBed.inject(HttpTestingController);
    expect(text()).toContain('Paso 1 · Tu cuenta');
    await type('signup-first-name', 'Marta');
    await type('signup-last-name', 'Gil');
    await type('signup-email', 'marta@blancos.mx');
    await type('signup-password', 'secreto123');
    await type('signup-confirm', 'secreto123');
    await submit();
    expect(text()).toContain('Paso 2 · Tu negocio');
    await submit();
    expect(text()).toContain('Escribe un RFC válido');
    await type('sup-name', 'Blancos del Centro');
    await type('sup-legal', 'Blancos del Centro SA de CV');
    await type('sup-rfc', 'BDC160404TT1');
    await type('sup-email', 'ventas@blancos.mx');
    await type('sup-phone', '4731234567');
    await submit();
    expect(text()).toContain('¿Qué vendes?');
    await submit();
    expect(text()).toContain('Elige al menos una categoría.');
    [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('Limpieza'))!.click();
    f.detectChanges();
    await type('sup-other', 'Cortinas a medida');
    [...el.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Agregar')!.click();
    f.detectChanges();
    expect(text()).toContain('Cortinas a medida');
    await submit();
    const req = http.expectOne((r) => r.url.endsWith('/supplier/register'));
    expect(req.request.body.supplier).toMatchObject({ name: 'Blancos del Centro', rfc: 'BDC160404TT1', categories: ['cleaning', 'Cortinas a medida'] });
    req.flush({ token: 'tok2' });
    await f.whenStable();
    expect(replace).toHaveBeenCalledWith('http://localhost:4300/entrar#token=tok2&volver=%2Finicio');
  });
});
