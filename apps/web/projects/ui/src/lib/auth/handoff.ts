import { ChangeDetectionStrategy, Component, InjectionToken, inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from './auth.store';

/** Spec 018 · CA-8: URL de la landing, donde vive el login único. Sin valor, cada app usa su propio login. */
export const LANDING_URL = new InjectionToken<string | null>('LANDING_URL', { factory: () => null });

/** Rutas del modal de acceso de la landing (spec 029). */
const LANDING_PATH = { entrar: 'iniciar-sesion', crear: 'crear-cuenta', recuperar: 'recuperar', restablecer: 'restablecer' } as const;
export type LandingView = keyof typeof LANDING_PATH;

/** Manda al modal de acceso de la landing, en la vista pedida, conservando los parámetros. */
export function goToLanding(landing: string, app: string, params: Record<string, string | undefined>, view: LandingView = 'entrar'): void {
  const q = new URLSearchParams({ app });
  for (const [k, v] of Object.entries(params)) if (v && k !== 'app') q.set(k, v);
  window.location.replace(`${landing}/${LANDING_PATH[view]}?${q}`);
}

/**
 * Spec 029 · CA-6: guard para las rutas viejas de acceso (`/login`, `/registro`, `/recuperar`, `/restablecer`).
 * No renderiza nada: manda a la landing con todos los parámetros de la URL (así siguen sirviendo los correos ya enviados).
 */
export function landingRedirect(app: 'business' | 'suppliers', view: LandingView): CanActivateFn {
  return (route) => {
    const landing = inject(LANDING_URL);
    if (landing) goToLanding(landing, app, route.queryParams as Record<string, string | undefined>, view);
    return false;
  };
}

/**
 * `/entrar#token=…&volver=…`: recibe la sesión que abrió la landing, borra el fragmento del historial
 * y entra a la app.
 */
@Component({
  selector: 'sd-handoff-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p class="grid min-h-dvh place-items-center text-sm text-slate-500" role="status">Entrando a Sonder…</p>`,
})
export class SdHandoffPage {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  constructor() {
    const params = new URLSearchParams(location.hash.slice(1));
    history.replaceState(null, '', location.pathname); // el token no se queda en el historial
    void this.enter(params.get('token'), params.get('volver'));
  }

  private async enter(token: string | null, volver: string | null) {
    if (token) this.auth.adopt(token);
    const ok = await this.auth.restore();
    const to = volver?.startsWith('/') && !volver.startsWith('//') ? volver : '/';
    await this.router.navigateByUrl(ok ? to : '/login', { replaceUrl: true });
  }
}
