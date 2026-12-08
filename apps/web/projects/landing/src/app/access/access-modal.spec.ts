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

  it('spec 063 · CA-1 sign in is the main view, without tabs, and says it is one access for all', () => {
    const { el, text } = open({ view: 'entrar', type: 'business' });
    expect(el.querySelector('[role="tablist"]')).toBeNull();
    expect(text()).toContain('Un solo acceso para empresas y proveedores');
  });

  it('spec 063 · CA-2 shows both signup paths and opens create account with the type marked', () => {
    const { el, text, click } = open({ view: 'entrar', type: 'business' });
    expect(text()).toContain('¿Aún no tienes cuenta?');
    expect(text()).toContain('Soy una empresa');
    click('Soy un proveedor');
    expect(text()).toContain('Crea tu cuenta de proveedor');
    expect(el.querySelectorAll('[role="radio"]')[1]!.getAttribute('aria-checked')).toBe('true');
  });

  it('spec 063 · CA-3 create account links back to sign in', () => {
    const { text, click } = open({ view: 'crear', type: 'business' });
    click('¿Ya tienes cuenta? Entra a tu cuenta');
    expect(text()).toContain('Entra a tu cuenta');
  });

  it('spec 063 · CA-5 a rejected login offers to create an account without saying if the email exists', async () => {
    const { f, el, text, click } = open({ view: 'entrar', type: 'business' });
    await f.whenStable();
    const http = TestBed.inject(HttpTestingController);
    for (const [id, v] of [['#access-email', 'nadie@x.mx'], ['#access-password', 'malo1234']]) {
      const input = el.querySelector(id) as HTMLInputElement;
      input.value = v; input.dispatchEvent(new Event('input'));
    }
    f.detectChanges();
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    http.expectOne((r) => r.url.endsWith('/auth/login')).flush(
      { message: 'Correo o contraseña incorrectos.', errors: { email: ['Correo o contraseña incorrectos.'] } },
      { status: 422, statusText: 'Unprocessable Content' });
    await f.whenStable();
    f.detectChanges();
    expect(text()).toContain('Correo o contraseña incorrectos.');
    click('¿Aún no tienes cuenta? Créala aquí');
    expect(text()).toContain('Crea la cuenta de tu empresa');
  });

  it('CA-2 asks the account type only when creating an account, in plain sentences', () => {
    const { text, el } = open({ view: 'crear', type: 'suppliers' });
    const options = [...el.querySelectorAll('[role="radio"]')];
    expect(options.map((o) => o.querySelector('.font-semibold')?.textContent?.trim())).toEqual(['Soy una empresa y quiero comprar', 'Soy un proveedor y quiero vender']);
    expect(options.map((o) => o.getAttribute('aria-checked'))).toEqual(['false', 'true']);
    expect(text()).toContain('Crea tu cuenta de proveedor');
  });

  it('CA-2 signing in needs no account type: one form for everyone', () => {
    const { el, text } = open({ view: 'entrar', type: 'suppliers' });
    expect(el.querySelector('[role="radiogroup"]')).toBeNull();
    expect(text()).toContain('Un solo acceso para empresas y proveedores');
  });

  it('CA-2 choosing the other type changes the form', () => {
    const { el, text, f } = open({ view: 'crear', type: 'business' });
    expect(text()).toContain('Crea la cuenta de tu empresa');
    (el.querySelectorAll('[role="radio"]')[1] as HTMLButtonElement).click();
    f.detectChanges();
    expect(text()).toContain('Crea tu cuenta de proveedor');
  });

  it('CA-7 uses descriptive texts and never "Proveedor nuevo"', () => {
    const { text } = open({ view: 'entrar', type: 'business' });
    expect(text()).toContain('Entra a tu cuenta');
    expect(text()).toContain('¿Aún no tienes cuenta?');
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
    f.detectChanges();
    expect(el.querySelector('button[type="submit"]')!.textContent).toContain('Entrando a tu panel de proveedor…');
    expect(assign).toHaveBeenCalledWith('http://localhost:4300/entrar#token=abc&volver=%2Frfqs%2F4');
  });

  it('CA-8 can be closed with the close button', () => {
    const { f, el } = open({ view: 'entrar', type: 'business' });
    (el.querySelector('button[aria-label="Cerrar"]') as HTMLButtonElement).click();
    f.detectChanges();
    expect(f.componentInstance.request()).toBeNull();
  });

  it('is wider only to create an account; signing in keeps the average width', () => {
    const create = open({ view: 'crear', type: 'business' });
    expect(create.el.querySelector('dialog')!.classList.contains('max-w-[36rem]')).toBe(true);
    const signIn = open({ view: 'entrar', type: 'business' });
    const dialog = signIn.el.querySelector('dialog')!;
    expect(dialog.classList.contains('max-w-[32rem]')).toBe(true);
    expect(dialog.classList.contains('max-w-[36rem]')).toBe(false);
  });

  it('does not close when a button inside is clicked with no pointer position (Enter on a form)', () => {
    const { f, el } = open({ view: 'entrar', type: 'business' });
    el.querySelector('dialog')!.getBoundingClientRect = () => new DOMRect(100, 100, 400, 400);
    const submit = el.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    submit.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 0, clientY: 0 }));
    f.detectChanges();
    expect(f.componentInstance.request()).not.toBeNull();
  });

  it('closes when the backdrop (the dialog itself) is clicked outside its box', () => {
    const { f, el } = open({ view: 'entrar', type: 'business' });
    el.querySelector('dialog')!.getBoundingClientRect = () => new DOMRect(100, 100, 400, 400);
    el.querySelector('dialog')!.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: -5, clientY: -5 }));
    f.detectChanges();
    expect(f.componentInstance.request()).toBeNull();
  });
});
