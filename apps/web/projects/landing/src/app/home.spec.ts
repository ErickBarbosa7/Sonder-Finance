import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HomePage } from './home';

describe('HomePage (specs 020 y 032)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HomePage], providers: [provideRouter([])] });
  });

  function render() {
    const fixture = TestBed.createComponent(HomePage);
    fixture.detectChanges();
    return {
      fixture,
      el: fixture.nativeElement as HTMLElement,
      text: fixture.nativeElement.textContent ?? '',
    };
  }

  it('032 · CA-1 muestra solo hero, cómo funciona y preguntas', () => {
    const { el } = render();
    const sections = [...el.querySelectorAll('main > section')].map((s) => s.id || s.getAttribute('aria-labelledby'));
    expect(sections).toHaveLength(3);
    expect(el.querySelector('[aria-label="Para quién es Sonder"]')).toBeNull();
    expect(el.querySelector('#proveedores')).toBeNull();
  });

  it('032 · CA-2 el hero tiene titular, frase y accesos a crear cuenta y entrar', () => {
    const { el, text } = render();
    expect(text).toContain('Pide, autoriza y compara cotizaciones antes de gastar.');
    expect(text).toContain('Crear cuenta de empresa');
    expect(text).toContain('Crear cuenta de proveedor');
    expect(text).toContain('Inicia sesión');
    expect(el.querySelector('.blur-3xl')).toBeNull();
  });

  it('032 · CA-3 el comparador de ejemplo enseña 3 cotizaciones y marca la mejor, sin métricas', () => {
    const { el, text } = render();
    const preview = el.querySelector('[aria-label="Vista previa del comparador de cotizaciones"]')!;
    expect(preview).not.toBeNull();
    expect(preview.querySelectorAll('ul > li')).toHaveLength(3);
    expect(preview.textContent).toContain('Ejemplo');
    expect(preview.textContent).toContain('$51,643.20');
    expect(preview.textContent).toContain('La más barata');
    expect(text).not.toContain('Contra lo estimado');
    expect(text).not.toContain('Sonder no elige por ti');
  });

  it('032 · CA-4 cómo funciona tiene 3 pasos', () => {
    const { el } = render();
    expect(el.querySelectorAll('#como-funciona ol > li')).toHaveLength(3);
    expect(el.querySelector('#como-funciona .rounded-2xl')).toBeNull();
  });

  it('032 · CA-5 hay 3 preguntas', () => {
    const { el } = render();
    expect(el.querySelectorAll('#preguntas details')).toHaveLength(3);
    expect(el.querySelector('#preguntas details > summary')).not.toBeNull();
  });

  it('032 · CA-6 el menú tiene 2 enlaces y las dos opciones de entrar', () => {
    const { el } = render();
    const links = [...el.querySelectorAll('header nav a[href^="#"]')].map((a) => a.textContent?.trim());
    expect(links).toEqual(['Cómo funciona', 'Preguntas']);
    expect(el.querySelector('header details > summary')?.textContent).toContain('Iniciar sesión');
    const options = [...el.querySelectorAll('header details button')].map((b) => b.textContent?.trim());
    expect(options).toEqual(['Entrar como empresa', 'Entrar como proveedor']);
  });

  it('032 · CA-8 / 029 los accesos abren el modal sin salir de la página', () => {
    const { el } = render();
    const texts = [...el.querySelectorAll('button')].map((b) => b.textContent?.trim());
    expect(texts).toContain('Crear cuenta de empresa');
    expect(texts).toContain('Crear cuenta de proveedor');
    expect(el.querySelector('a[href*="/registro"]')).toBeNull();
    expect(el.querySelector('a[href="/crear-cuenta"]')).toBeNull();
    expect(el.querySelector('[role="button"]')).toBeNull();
  });
});
