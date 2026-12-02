import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SignupPage } from './signup';

describe('SignupPage (spec 020)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SignupPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('CA-7 usa el panel editorial compartido', () => {
    const fixture = TestBed.createComponent(SignupPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(text).toContain('Empresas');
    expect(text).toContain('Solicitudes, cotizaciones y órdenes de compra en un solo lugar.');
    expect(text).toContain('Crea la cuenta de tu empresa');
    expect(text).not.toContain('Empieza a comprar con orden.');
    expect(el.querySelector('.blur-3xl')).toBeNull();
    expect(el.querySelector('.rotate-')).toBeNull();
  });

  it('CA-7 conserva dos pasos, progreso y confirmación de contraseña', () => {
    const fixture = TestBed.createComponent(SignupPage);
    (fixture.componentInstance as unknown as { step: { set(v: number): void } }).step.set(2);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('ol[aria-label="Pasos"] li')).not.toBeNull();
    expect(el.querySelectorAll('ol[aria-label="Pasos"] li')).toHaveLength(2);
    expect(el.querySelector('#password2')).not.toBeNull();
    expect(el.textContent).toContain('Confirmar contraseña');
  });
});
