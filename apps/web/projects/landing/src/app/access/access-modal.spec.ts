import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AccessModal } from './access-modal';
import { AccessRequest } from './access-state';

describe('AccessModal (spec 029)', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
    TestBed.configureTestingModule({ imports: [AccessModal], providers: [provideHttpClient(), provideHttpClientTesting()] });
  });

  function open(request: AccessRequest) {
    const f = TestBed.createComponent(AccessModal);
    f.componentRef.setInput('request', request);
    f.detectChanges();
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    return { f, el, text: () => el.textContent ?? '', click: (label: string) => {
      [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(label))!.click();
      f.detectChanges();
    } };
  }

  it('CA-1 shows sign in and create account as tabs of the same modal', () => {
    const { el } = open({ view: 'entrar', type: 'business' });
    const tabs = [...el.querySelectorAll('[role="tab"]')].map((t) => t.textContent?.trim());
    expect(tabs).toEqual(['Iniciar sesión', 'Crear cuenta']);
  });

  it('CA-2 asks the account type and respects the requested one', () => {
    const { text, el } = open({ view: 'entrar', type: 'suppliers' });
    expect(text()).toContain('Soy una empresa y quiero comprar');
    expect(text()).toContain('Soy un proveedor y quiero vender');
    expect(text()).toContain('Acceso para proveedores');
    const pressed = [...el.querySelectorAll('button[aria-pressed="true"]')].map((b) => b.textContent);
    expect(pressed.join(' ')).toContain('Soy un proveedor y quiero vender');
  });

  it('CA-7 uses descriptive texts and never "Proveedor nuevo"', () => {
    const { text } = open({ view: 'entrar', type: 'business' });
    expect(text()).toContain('Entra a tu cuenta');
    expect(text()).toContain('¿Aún no tienes cuenta? Crea la cuenta de tu empresa');
    expect(text()).not.toContain('Proveedor nuevo');
  });

  it('CA-5 moves to the recover step and back without leaving the modal', () => {
    const { text, click, el } = open({ view: 'entrar', type: 'business' });
    click('¿Olvidaste tu contraseña?');
    expect(text()).toContain('Recupera tu acceso');
    expect(el.querySelector('#forgot-email')).not.toBeNull();
    click('Volver a entrar a tu cuenta');
    expect(text()).toContain('Entra a tu cuenta');
  });

  it('CA-5 opens straight on the new-password step from an email link', () => {
    const { text, el } = open({ view: 'restablecer', type: 'suppliers', token: 't', email: 'ana@proveedor.mx', invite: true });
    expect(text()).toContain('Crea tu contraseña');
    expect(text()).toContain('ana@proveedor.mx');
    expect(el.querySelector('[role="tablist"]')).toBeNull();
  });

  it('CA-6 sends a successful login to the right app with the token in the fragment', async () => {
    const assign = vi.fn();
    Object.defineProperty(window, 'location', { value: { ...window.location, replace: assign }, writable: true });
    const { f, el } = open({ view: 'entrar', type: 'suppliers', volver: '/rfqs/4' });
    await f.whenStable(); // ngModel registra sus controles de forma asíncrona
    const http = TestBed.inject(HttpTestingController);
    (el.querySelector('#access-email') as HTMLInputElement).value = 'ana@proveedor.mx';
    (el.querySelector('#access-email') as HTMLInputElement).dispatchEvent(new Event('input'));
    (el.querySelector('#access-password') as HTMLInputElement).value = 'secreto123';
    (el.querySelector('#access-password') as HTMLInputElement).dispatchEvent(new Event('input'));
    f.detectChanges();
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    f.detectChanges();
    const req = http.expectOne((r) => r.url.endsWith('/auth/login'));
    req.flush({ token: 'abc', user: { type: 'supplier' } });
    await f.whenStable();
    expect(assign).toHaveBeenCalledWith('http://localhost:4300/entrar#token=abc&volver=%2Frfqs%2F4');
  });

  it('CA-8 can be closed with the close button', () => {
    const { f, el } = open({ view: 'entrar', type: 'business' });
    (el.querySelector('button[aria-label="Cerrar"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.request()).toBeNull();
  });
});
