import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore, CompanyRole } from 'ui';

/** Spec 037 · RN-1: qué roles ven cada sección. Las que no aparecen las ve cualquier usuario. */
export const SECTION_ROLES: Readonly<Record<string, readonly CompanyRole[]>> = {
  '/aprobaciones': ['admin'],
  '/cotizaciones': ['admin', 'buyer'],
  '/ordenes': ['admin', 'buyer'],
  '/recepciones': ['admin', 'buyer'],
  '/proveedores': ['admin', 'buyer'],
  '/empresa': ['admin'],
  '/usuarios': ['admin'],
  '/departamentos': ['admin'],
};

export function canAccess(roles: readonly CompanyRole[], path: string): boolean {
  const section = '/' + path.replace(/^\//, '').split(/[/?#]/)[0];
  const allowed = SECTION_ROLES[section];
  return !allowed || roles.some((r) => allowed.includes(r));
}

/** Spec 037 · CA-5: sin acceso a la sección, vuelve a Inicio. */
export const roleGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthStore);
  return canAccess(auth.roles(), state.url) || inject(Router).createUrlTree(['/inicio']);
};
