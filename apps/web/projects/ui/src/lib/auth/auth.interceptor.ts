import { HttpContext, HttpContextToken, HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, tap, throwError } from 'rxjs';
import { AuthStore } from './auth.store';

/** Métodos que cambian datos: tras uno exitoso se recarga la sesión (nombre de empresa, proveedor, roles). */
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
/** Rutas de sesión que ya devuelven o limpian el usuario por su cuenta. */
const SESSION_PATH = '/auth/';

/** Marca peticiones de fondo (avisos leídos, secciones visitadas) que no cambian datos de la sesión. */
export const SKIP_SESSION_REFRESH = new HttpContextToken<boolean>(() => false);
export const skipSessionRefresh = () => new HttpContext().set(SKIP_SESSION_REFRESH, true);

/** Agrega token, Accept JSON y empresa activa; ante 401 cierra sesión; tras un cambio recarga la sesión. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthStore);
  const router = inject(Router);

  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = auth.token();
  const company = auth.company();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (company) headers['X-Company-Id'] = String(company.id);

  const refreshesSession = token !== null && MUTATING_METHODS.has(req.method) && !req.url.includes(SESSION_PATH)
    && !req.context.get(SKIP_SESSION_REFRESH);

  return next(req.clone({ setHeaders: headers })).pipe(
    tap((event) => {
      if (refreshesSession && event instanceof HttpResponse) void auth.refresh();
    }),
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && !req.url.endsWith('/auth/login')) {
        auth.clear();
        void router.navigate(['/login'], { queryParams: { expirada: 1 } });
      }
      return throwError(() => err);
    }),
  );
};
