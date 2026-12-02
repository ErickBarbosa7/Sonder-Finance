import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { LANDING_URL, goToLanding, landingRedirect } from './handoff';

describe('landing redirects (spec 029 · CA-6)', () => {
  let replace: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    replace = vi.fn();
    Object.defineProperty(window, 'location', { value: { ...window.location, replace }, writable: true });
  });

  it('opens the sign in view of the landing keeping where to come back to', () => {
    goToLanding('http://localhost:4201', 'suppliers', { volver: '/rfqs/4', expirada: undefined });
    expect(replace).toHaveBeenCalledWith('http://localhost:4201/iniciar-sesion?app=suppliers&volver=%2Frfqs%2F4');
  });

  it('maps each view to its landing route', () => {
    goToLanding('http://l', 'business', {}, 'crear');
    goToLanding('http://l', 'business', {}, 'recuperar');
    expect(replace.mock.calls.map((c) => c[0])).toEqual(['http://l/crear-cuenta?app=business', 'http://l/recuperar?app=business']);
  });

  it('keeps token, email and invite so old password emails still work', () => {
    TestBed.configureTestingModule({ providers: [{ provide: LANDING_URL, useValue: 'http://localhost:4201' }] });
    const route = { queryParams: { token: 't', email: 'a@b.mx', invite: '1' } } as unknown as ActivatedRouteSnapshot;
    const allowed = TestBed.runInInjectionContext(() => landingRedirect('suppliers', 'restablecer')(route, {} as RouterStateSnapshot));
    expect(allowed).toBe(false);
    expect(replace).toHaveBeenCalledWith('http://localhost:4201/restablecer?app=suppliers&token=t&email=a%40b.mx&invite=1');
  });
});
