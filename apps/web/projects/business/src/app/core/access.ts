import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore, CompanyRole, isRequesterOnly } from 'ui';
import { environment } from '../../environments/environment';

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
  // Spec 038 · CA-4: quien solo pide usa la app móvil.
  if (isRequesterOnly(auth.roles())) {
    goTo(environment.mobileUrl);
    return false;
  }
  return canAccess(auth.roles(), state.url) || inject(Router).createUrlTree(['/inicio']);
};

/** Navegación fuera de Business; separada para poder probar el guard. */
export const external = { goTo: (url: string) => window.location.replace(url) };
function goTo(url: string): void { external.goTo(url); }
