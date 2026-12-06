import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from './auth.store';

export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  return (await auth.restore()) || router.createUrlTree(['/login'], { queryParams: { volver: state.url } });
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthStore);
  return auth.isAuthenticated() ? inject(Router).createUrlTree(['/']) : true;
};

/** Spec 047 · CA-3: mientras la contraseña sea temporal, solo se puede entrar a la pantalla de cambio. */
export const passwordChangeGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthStore);
  const mustChange = auth.user()?.must_change_password === true;
  const onChangePage = state.url.startsWith(CHANGE_PASSWORD_PATH);
  if (mustChange && !onChangePage) return inject(Router).createUrlTree([CHANGE_PASSWORD_PATH]);
  if (!mustChange && onChangePage) return inject(Router).createUrlTree(['/']);
  return true;
};

export const CHANGE_PASSWORD_PATH = '/cambiar-contrasena';
