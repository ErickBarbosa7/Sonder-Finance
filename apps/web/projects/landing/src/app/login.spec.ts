import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { handoffUrl, LoginPage, safeReturnPath } from './login';

describe('LoginPage (spec 020)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  function render(app?: string) {
    const fixture = TestBed.createComponent(LoginPage);
    if (app) fixture.componentRef.setInput('app', app);
    fixture.detectChanges();
    return {
      fixture,
      el: fixture.nativeElement as HTMLElement,
      text: fixture.nativeElement.textContent ?? '',
    };
  }

  it('CA-6 usa la frase de producto y quita la decoración de plantilla', () => {
    const { el, text } = render('suppliers');
    expect(text).toContain('Proveedores');
    expect(text).toContain('Cotizaciones y órdenes de compra de tus clientes en un solo lugar.');
    expect(text).toContain('Inicia sesión');
    expect(text).not.toContain('Qué bueno verte.');
    expect(el.querySelector('.blur-3xl')).toBeNull();
    expect(el.querySelector('.rotate-')).toBeNull();
  });

  it('CA-6 muestra la frase de empresas por defecto', () => {
    const { text } = render();
    expect(text).toContain('Empresas');
    expect(text).toContain('Solicitudes, cotizaciones y órdenes de compra en un solo lugar.');
  });

  it('CA-8 solo acepta rutas internas de la app que pidió el acceso', () => {
    expect(safeReturnPath('/solicitudes', 'business', 'business')).toBe('/solicitudes');
    expect(safeReturnPath('/cotizaciones', 'suppliers', 'business')).toBe('/');
    expect(safeReturnPath('//evil.example', undefined, 'business')).toBe('/');
    expect(safeReturnPath('../solicitudes', undefined, 'business')).toBe('/');
  });

  it('CA-8 manda el token en el fragmento y conserva la ruta interna', () => {
    const url = handoffUrl('https://business.example', 'abc123', '/solicitudes');
    expect(url).toContain('https://business.example/entrar#');
    expect(url).toContain('token=abc123');
    expect(url).toContain('volver=%2Fsolicitudes');
  });

  it('CA-8 valida los campos antes de llamar a la API', async () => {
    const { fixture } = render();
    await (fixture.componentInstance as unknown as { submit(): Promise<void> }).submit();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Escribe tu correo y tu contraseña.');
  });
});
