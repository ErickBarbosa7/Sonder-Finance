import { ChangeDetectionStrategy, Component, InjectionToken, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthStore } from './auth.store';

/** Spec 018 · CA-8: URL de la landing, donde vive el login único. Sin valor, cada app usa su propio login. */
export const LANDING_URL = new InjectionToken<string | null>('LANDING_URL', { factory: () => null });

/** Manda al login único de la landing conservando a dónde volver. */
export function goToLanding(landing: string, app: string, params: Record<string, string | undefined>): void {
  const q = new URLSearchParams({ app });
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  window.location.replace(`${landing}/iniciar-sesion?${q}`);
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
