import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { LucideArrowLeft, LucideEye, LucideEyeOff } from '@lucide/angular';
import { environment } from '../environments/environment';
import { AuthAside } from './auth-aside';

interface LoginResponse {
  token: string;
  user: { type: 'company' | 'supplier' };
}
type Target = 'business' | 'suppliers';

const BUSINESS_PHRASE = 'Solicitudes, cotizaciones y órdenes de compra en un solo lugar.';
const SUPPLIER_PHRASE = 'Cotizaciones y órdenes de compra de tus clientes en un solo lugar.';

/** Solo rutas internas de la app que pidió el acceso. Specs 018 y 020. */
export function safeReturnPath(
  back: string | undefined,
  app: string | undefined,
  target: Target,
): string {
  return back?.startsWith('/') && !back.startsWith('//') && (!app || app === target) ? back : '/';
}

/** El token viaja en el fragmento; ningún servidor lo recibe. */
export function handoffUrl(base: string, token: string, volver: string): string {
  return `${base}/entrar#${new URLSearchParams({ token, volver })}`;
}

/**
 * Spec 018 · CA-8 y spec 020 · CA-6: login único sobre panel editorial Alpine Sage.
 * Autentica contra la API y pasa la sesión a Business o Suppliers según el tipo de cuenta.
 */
@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, AuthAside, LucideArrowLeft, LucideEye, LucideEyeOff],
  host: {
    class: 'grid min-h-dvh lg:grid-cols-[0.95fr_1fr]',
    style: 'background: var(--as-bg);',
  },
  template: `
    <app-auth-aside [appLabel]="asideLabel()" [subtitle]="asideSubtitle()" />

    <section
      class="flex items-center justify-center px-5 py-14 sm:px-10"
      style="background: var(--as-bg);"
    >
      <div class="w-full max-w-[26rem]">

        <a
          routerLink="/"
          class="mb-10 inline-flex items-center gap-1.5 text-sm font-medium transition-colors sd-link"
          style="color: var(--as-text-secondary);"
        >
          <svg lucideArrowLeft size="14" aria-hidden="true"></svg> Inicio
        </a>

        <!-- marca móvil -->
        <div class="mb-8 lg:hidden">
          <p
            class="font-bold"
            style="color: var(--as-text); font-size: clamp(2rem, 6vw, 2.5rem); letter-spacing: -0.04em; line-height: 0.99;"
          >Sonder</p>
          <p class="mt-2 text-sm leading-relaxed" style="color: var(--as-text-secondary);">{{ asideSubtitle() }}</p>
        </div>

        <!-- tarjeta del formulario -->
        <div
          class="p-8 sm:p-10"
          style="background: var(--as-card); border: 1px solid var(--as-border); border-radius: 12px; box-shadow: var(--as-shadow);"
        >
          <h1
            class="font-bold text-balance"
            style="color: var(--as-text); font-size: 1.625rem; letter-spacing: -0.03em; line-height: 1.15;"
          >
            Inicia sesión
          </h1>
          <p class="mt-2 text-sm leading-relaxed" style="color: var(--as-text-secondary);">
            Empresas y proveedores entran aquí. Te llevamos a tu espacio.
          </p>

          @if (expirada()) {
            <p
              class="mt-6 rounded-xl px-4 py-3 text-sm"
              style="border: 1px solid rgba(180,130,60,.28); background: rgba(180,130,60,.07); color: var(--as-text);"
              role="status"
            >
              Tu sesión expiró. Vuelve a iniciar sesión.
            </p>
          }
          @if (error()) {
            <p
              class="mt-6 rounded-xl px-4 py-3 text-sm"
              style="border: 1px solid rgba(180,50,50,.22); background: rgba(180,50,50,.06); color: var(--as-text);"
              role="alert"
            >
              {{ error() }}
            </p>
          }

          <form (ngSubmit)="submit()" class="mt-8 space-y-5" novalidate>
            <div>
              <label
                for="email"
                class="mb-1.5 block text-sm font-medium"
                style="color: var(--as-text);"
              >Correo electrónico</label>
              <input
                id="email"
                name="email"
                type="email"
                autocomplete="email"
                [(ngModel)]="email"
                placeholder="nombre@empresa.com"
                class="sd-input block h-11 w-full px-3.5 text-[15px] transition-all"
                style="background: var(--as-surface); border: 1px solid var(--as-border-strong); border-radius: 8px; color: var(--as-text);"
              />
            </div>
            <div>
              <div class="mb-1.5 flex items-center justify-between">
                <label for="password" class="text-sm font-medium" style="color: var(--as-text);">
                  Contraseña
                </label>
                <a
                  [href]="businessUrl + '/recuperar'"
                  class="text-xs font-medium transition-colors sd-link"
                  style="color: var(--as-accent);"
                >¿La olvidaste?</a>
              </div>
              <div class="relative">
                <input
                  id="password"
                  name="password"
                  [type]="show() ? 'text' : 'password'"
                  autocomplete="current-password"
                  [(ngModel)]="password"
                  class="sd-input block h-11 w-full px-3.5 pr-11 text-[15px] transition-all"
                  style="background: var(--as-surface); border: 1px solid var(--as-border-strong); border-radius: 8px; color: var(--as-text);"
                />
                <button
                  type="button"
                  (click)="show.set(!show())"
                  [attr.aria-label]="show() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                  class="absolute inset-y-0 right-0 grid w-11 place-items-center transition-colors"
                  style="color: var(--as-text-secondary);"
                >
                  @if (show()) {
                    <svg lucideEyeOff size="16"></svg>
                  } @else {
                    <svg lucideEye size="16"></svg>
                  }
                </button>
              </div>
            </div>
            <button
              type="submit"
              [disabled]="loading()"
              class="sd-btn-primary mt-2 inline-flex h-12 w-full items-center justify-center text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-60"
              style="background: var(--as-accent); color: var(--as-accent-text); border-radius: 999px; white-space: nowrap;"
            >
              {{ loading() ? 'Entrando…' : 'Iniciar sesión' }}
            </button>
          </form>
        </div>

        <!-- pie: enlaces secundarios con · -->
        <p class="mt-6 text-center text-sm" style="color: var(--as-text-secondary);">
          ¿Empresa nueva?
          <a routerLink="/crear-cuenta" class="font-medium sd-link" style="color: var(--as-accent);">Crea una cuenta</a>
          <span class="mx-2" aria-hidden="true">·</span>
          <a [href]="suppliersUrl + '/registro'" class="font-medium sd-link" style="color: var(--as-accent);">Proveedor gratis</a>
        </p>
      </div>
    </section>
  `,
})
export class LoginPage {
  /** Query params que mandan las apps y el menú de la landing. */
  readonly app = input<string>();
  readonly volver = input<string>();
  readonly expirada = input<string>();

  private readonly http = inject(HttpClient);
  protected readonly businessUrl = environment.businessUrl;
  protected readonly suppliersUrl = environment.suppliersUrl;
  protected email = '';
  protected password = '';
  protected readonly show = signal(false);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly asideLabel = computed(() =>
    this.app() === 'suppliers'
      ? 'Proveedores'
      : this.app() === 'business'
        ? 'Empresas'
        : 'Acceso único',
  );
  protected readonly asideSubtitle = computed(() =>
    this.app() === 'suppliers' ? SUPPLIER_PHRASE : BUSINESS_PHRASE,
  );

  protected async submit() {
    this.error.set(null);
    if (!this.email.trim() || !this.password) {
      this.error.set('Escribe tu correo y tu contraseña.');
      return;
    }
    this.loading.set(true);
    try {
      const res = await firstValueFrom(
        this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, {
          email: this.email.trim(),
          password: this.password,
          client: 'web',
        }),
      );
      const target: Target = res.user.type === 'supplier' ? 'suppliers' : 'business';
      const base = target === 'suppliers' ? this.suppliersUrl : this.businessUrl;
      const volver = safeReturnPath(this.volver(), this.app(), target);
      window.location.replace(handoffUrl(base, res.token, volver));
    } catch (e) {
      const msg =
        e instanceof HttpErrorResponse ? (e.error?.errors?.email?.[0] ?? e.error?.message) : null;
      this.error.set(msg ?? 'No pudimos iniciar sesión. Revisa tu conexión e inténtalo de nuevo.');
      this.loading.set(false);
    }
  }
}
