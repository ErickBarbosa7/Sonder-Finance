import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '../api/api';
import { AuthStore } from '../auth/auth.store';
import { LANDING_URL } from '../auth/handoff';
import { SdSettingsPage } from './settings-page';

const memory = new Map<string, string>();
const storage = {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => void memory.set(k, String(v)),
  removeItem: (k: string) => void memory.delete(k),
};

function render(landing: string | null) {
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      { provide: API_URL, useValue: '/api' },
      { provide: AuthStore, useValue: { user: signal({ id: 1, name: 'Ana', email: 'ana@test' }), company: signal({ name: 'ACME', roles: [] }), isAuthenticated: () => false } },
      { provide: LANDING_URL, useValue: landing },
    ],
  });
  const fixture = TestBed.createComponent(SdSettingsPage);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('SdSettingsPage · eliminar cuenta (spec 040 · CA-12)', () => {
  it('muestra el enlace a /eliminar-cuenta de la landing', () => {
    const a = render('https://landing.test/').querySelector<HTMLAnchorElement>('a[href$="/eliminar-cuenta"]');
    expect(a?.href).toBe('https://landing.test/eliminar-cuenta');
    expect(a?.target).toBe('_blank');
  });

  it('oculta el enlace sin LANDING_URL', () => {
    expect(render(null).querySelector('a[href$="/eliminar-cuenta"]')).toBeNull();
  });
});

describe('SdSettingsPage · tema cálido y ayudas (spec 063)', () => {
  it('CA-1 ofrece el tema Cálido', () => {
    expect(render(null).textContent).toContain('Cálido');
  });

  it('CA-6 ya no muestra "Volver a ver las ayudas"', () => {
    expect(render(null).textContent).not.toContain('Volver a ver las ayudas');
  });
});
