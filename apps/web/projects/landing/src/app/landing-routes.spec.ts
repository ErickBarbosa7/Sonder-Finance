import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';

/** Spec 029 · CA-9: las rutas viejas abren el modal en la vista que corresponde. */
describe('landing routes open the access modal (spec 029 · CA-9)', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
    const routerProviders = appConfig.providers.filter((p) => typeof p === 'object' && p !== null && 'ɵproviders' in p);
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), ...routerProviders] });
  });

  async function visit(url: string) {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    harness.detectChanges();
    return harness.routeNativeElement as HTMLElement;
  }

  it('/iniciar-sesion?app=suppliers opens sign in for suppliers', async () => {
    const el = await visit('/iniciar-sesion?app=suppliers&volver=%2Frfqs');
    expect(el.querySelector('dialog')?.hasAttribute('open')).toBe(true);
    expect(el.querySelector('dialog')?.textContent).toContain('Entra a tu cuenta');
  }, 30_000); // la primera ruta carga el componente de forma diferida

  it('/crear-cuenta opens create account', async () => {
    const el = await visit('/crear-cuenta');
    expect(el.querySelector('dialog')?.textContent).toContain('Crea la cuenta de tu empresa');
  });

  it('/restablecer?token=…&invite=1 opens the new-password step', async () => {
    const el = await visit('/restablecer?token=t&email=ana%40mail.mx&invite=1&app=suppliers');
    expect(el.querySelector('dialog')?.textContent).toContain('Crea tu contraseña');
    expect(el.querySelector('dialog')?.textContent).toContain('ana@mail.mx');
  });

  it('the home page itself starts with the modal closed', async () => {
    const el = await visit('/');
    expect(el.querySelector('dialog')?.hasAttribute('open')).toBe(false);
  });

  it('/privacidad muestra el aviso de privacidad (spec 040 · CA-7)', async () => {
    const el = await visit('/privacidad');
    expect(el.textContent).toContain('Política de privacidad');
    expect(el.textContent).toContain('Qué datos recabamos');
  });

  it('/eliminar-cuenta muestra el formulario de baja (spec 040 · CA-8)', async () => {
    const el = await visit('/eliminar-cuenta');
    expect(el.textContent).toContain('Eliminar mi cuenta');
    expect(el.querySelector('form')).not.toBeNull();
    expect(el.querySelector('input#email')).not.toBeNull();
    expect(el.textContent).toContain('Cómo solicitar la eliminación');
    expect(el.textContent).toContain('Qué datos eliminamos');
    expect(el.textContent).toContain('Qué datos conservamos');
  });
});
