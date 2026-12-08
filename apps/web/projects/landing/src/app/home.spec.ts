import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HomePage } from './home';

describe('HomePage (specs 020, 032 y 064)', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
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

  it('064 · CA-1 muestra hero, empresas y proveedores, preguntas y cierre', () => {
    const { el } = render();
    expect(el.querySelectorAll('main > section')).toHaveLength(4);
    expect(el.querySelector('#empresas')).not.toBeNull();
    expect(el.querySelector('#proveedores')).not.toBeNull();
  });

  it('064 · CA-2 el hero tiene titular, frase y dos acciones, sin etiqueta en mayúsculas', () => {
    const { el, text } = render();
    expect(text).toContain('Compara cotizaciones y compra mejor.');
    const hero = el.querySelector('#inicio')!;
    expect([...hero.querySelectorAll('button')].map((b) => b.textContent?.trim())).toEqual(['Crear cuenta de empresa', 'Soy proveedor']);
    expect(hero.querySelector('.uppercase')).toBeNull();
  });

  it('064 · CA-3 el comparador de ejemplo enseña 3 cotizaciones y marca la más barata y la más rápida', () => {
    const { el } = render();
    const preview = el.querySelector('[aria-label="Vista previa del comparador de cotizaciones"]')!;
    expect(preview.querySelectorAll('ul > li')).toHaveLength(3);
    expect(preview.textContent).toContain('Ejemplo');
    expect(preview.textContent).toContain('$51,643.20');
    expect(preview.textContent).toContain('La más barata');
    expect(preview.textContent).toContain('Entrega más rápida');
  });

  it('064 · CA-4 no hay listas numeradas de pasos', () => {
    const { el, text } = render();
    expect(el.querySelector('main ol')).toBeNull();
    expect(text).not.toContain('01');
  });

  it('064 · CA-5 hay 3 preguntas', () => {
    const { el } = render();
    expect(el.querySelectorAll('#preguntas details')).toHaveLength(3);
  });

  it('064 · CA-6 el menú enlaza a empresas, proveedores y preguntas, con un solo botón de entrar', () => {
    const { el } = render();
    const links = [...el.querySelectorAll('header nav a[href^="#"]')].map((a) => a.textContent?.trim());
    expect(links).toEqual(['Para empresas', 'Para proveedores', 'Preguntas']);
    expect(el.querySelector('header details')).toBeNull();
    expect([...el.querySelectorAll('header button')].map((b) => b.textContent?.trim())).toEqual(['Iniciar sesión', 'Crear cuenta']);
  });

  it('064 · CA-7 / 029 los accesos abren el modal sin salir de la página', () => {
    const { el, fixture } = render();
    expect(el.querySelector('a[href="/crear-cuenta"]')).toBeNull();
    [...el.querySelectorAll<HTMLButtonElement>('#proveedores button')][0]!.click();
    fixture.detectChanges();
    expect((fixture.componentInstance as unknown as { access: () => unknown }).access()).toEqual({ view: 'crear', type: 'suppliers' });
  });

  it('066 · CA-5 el menú resalta solo la tarjeta elegida y cambia al tocar la otra', async () => {
    Element.prototype.scrollIntoView = vi.fn();
    const { el, fixture } = render();
    const go = async (id: string) => {
      el.querySelector<HTMLAnchorElement>(`header a[href="#${id}"]`)!.click();
      await new Promise((r) => requestAnimationFrame(r));
      fixture.detectChanges();
    };
    await go('empresas');
    expect(el.querySelector('#empresas')!.classList).toContain('sd-target-on');
    await go('proveedores');
    expect(el.querySelector('#proveedores')!.classList).toContain('sd-target-on');
    expect(el.querySelector('#empresas')!.classList).not.toContain('sd-target-on');
  });
});
