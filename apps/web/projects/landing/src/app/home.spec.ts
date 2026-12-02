import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HomePage } from './home';

describe('HomePage (spec 020)', () => {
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

  it('CA-1 usa un hero editorial sin decoración de plantilla', () => {
    const { el, text } = render();
    expect(text).toContain('Pide, autoriza y compara cotizaciones antes de gastar.');
    expect(text).toContain('Crear cuenta de empresa');
    expect(text).toContain('Crear cuenta de proveedor');
    expect(el.querySelector('.blur-3xl')).toBeNull();
    expect(el.querySelector('.shadow-2xl')).toBeNull();
    expect(el.querySelector('.rotate-')).toBeNull();
  });

  it('CA-2 deriva veredicto, barras y estimado de los mismos montos', () => {
    const { el, text } = render();
    expect(
      el.querySelectorAll('[aria-label="Vista previa del comparador de cotizaciones"]'),
    ).toHaveLength(1);
    expect(text).toContain('Blancos del Centro es la más barata: $51,643.20');
    expect(text).toContain('$2,853.60 menos (5.2%) que Textiles Bajío.');
    expect(text).toContain('Textiles Bajío entrega en 3 días, por $2,853.60 más.');
    expect(text).toContain('+$5,204.00 sobre lo estimado');
  });

  it('CA-3 muestra cinco pasos en una línea, sin tarjetas', () => {
    const { el, text } = render();
    const section = el.querySelector('#como-funciona')!;
    expect(section.querySelectorAll('ol > li')).toHaveLength(5);
    expect(section.querySelector('.rounded-2xl')).toBeNull();
    expect(text).toContain('Cualquier empleado');
    expect(text).toContain('Administrador');
  });

  it('CA-4 separa empresas y proveedores en dos columnas con reglas', () => {
    const { el } = render();
    const section = el.querySelector('[aria-label="Para quién es Sonder"]')!;
    expect(section.querySelectorAll('article')).toHaveLength(2);
    expect(section.querySelector('.bg-primary-50')).toBeNull();
  });

  it('CA-5 ofrece entrar como empresa o como proveedor en la barra superior', () => {
    const { el } = render();
    expect(el.querySelector('header details > summary')?.textContent).toContain('Iniciar sesión');
    const options = [...el.querySelectorAll('header details button')].map((b) => b.textContent?.trim());
    expect(options).toEqual(['Entrar como empresa', 'Entrar como proveedor']);
  });

  it('029 · CA-1 los accesos abren el modal sin salir de la página', () => {
    const { el } = render();
    const texts = [...el.querySelectorAll('button')].map((b) => b.textContent?.trim());
    expect(texts).toContain('Crear cuenta de empresa');
    expect(texts).toContain('Crear cuenta de proveedor');
    expect(el.querySelector('a[href*="/registro"]')).toBeNull();
    expect(el.querySelector('a[href="/crear-cuenta"]')).toBeNull();
  });

  it('CA-8 mantiene la maqueta etiquetada y usa controles nativos', () => {
    const { el } = render();
    expect(
      el.querySelector('[aria-label="Vista previa del comparador de cotizaciones"]'),
    ).not.toBeNull();
    expect(el.querySelector('header details > summary')).not.toBeNull();
    expect(el.querySelector('#preguntas details > summary')).not.toBeNull();
    expect(el.querySelector('[role="button"]')).toBeNull();
  });
});
