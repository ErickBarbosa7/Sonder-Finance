import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { AuthStore, CompanyRole } from 'ui';
import { canAccess, external, roleGuard } from './access';
import { AppLayout } from './app-layout';

const ALL = ['/inicio', '/solicitudes', '/aprobaciones', '/cotizaciones', '/ordenes', '/recepciones', '/proveedores', '/empresa', '/usuarios', '/departamentos', '/configuracion'];
const visible = (roles: CompanyRole[]) => ALL.filter((p) => canAccess(roles, p));

describe('business access by role (spec 037)', () => {
  it('CA-1: requester sees home, requests and settings only', () => {
    expect(visible(['requester'])).toEqual(['/inicio', '/solicitudes', '/configuracion']);
  });

  it('CA-2: buyer adds sourcing sections, no approvals or admin', () => {
    expect(visible(['buyer'])).toEqual(['/inicio', '/solicitudes', '/cotizaciones', '/ordenes', '/recepciones', '/proveedores', '/configuracion']);
  });

  it('CA-3: admin sees everything; roles add up', () => {
    expect(visible(['admin'])).toEqual(ALL);
    expect(visible(['requester', 'buyer'])).toEqual(visible(['buyer']));
  });

  it('matches detail routes and query strings by section', () => {
    expect(canAccess(['requester'], '/cotizaciones/12')).toBe(false);
    expect(canAccess(['requester'], '/solicitudes/nueva?x=1')).toBe(true);
  });

  describe('with Angular', () => {
    const roles = signal<CompanyRole[]>([]);
    beforeEach(() => TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthStore, useValue: { roles, user: signal(null), company: signal(null), initials: signal(''), companies: signal([]) } }],
    }));

    it('CA-4: menu drops groups with no visible items', () => {
      roles.set(['requester']);
      const nav = TestBed.runInInjectionContext(() => new AppLayout())['nav']();
      expect(nav.map((g) => g.title)).toEqual(['Principal', 'Administración']);
      expect(nav.flatMap((g) => g.items.map((i) => i.path))).toEqual(['/inicio', '/solicitudes', '/configuracion']);
    });

    it('CA-5: guard sends a user without access back to /inicio', () => {
      roles.set(['buyer']);
      const run = (url: string) => TestBed.runInInjectionContext(() => roleGuard({} as never, { url } as never));
      const denied = run('/usuarios') as UrlTree;
      expect(TestBed.inject(Router).serializeUrl(denied)).toBe('/inicio');
      roles.set(['buyer']);
      expect(run('/solicitudes')).toBe(true);
    });

    it('spec 038 · CA-4: requester-only user is sent to the mobile app', () => {
      const go = vi.spyOn(external, 'goTo').mockImplementation(() => undefined);
      roles.set(['requester']);
      const result = TestBed.runInInjectionContext(() => roleGuard({} as never, { url: '/solicitudes' } as never));
      expect(result).toBe(false);
      expect(go).toHaveBeenCalledWith('http://localhost:5000');
      go.mockRestore();
    });
  });
});
