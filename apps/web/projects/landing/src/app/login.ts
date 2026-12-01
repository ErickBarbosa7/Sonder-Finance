import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { LucideArrowLeft, LucideEye, LucideEyeOff } from '@lucide/angular';
import { environment } from '../environments/environment';

interface LoginResponse { token: string; user: { type: 'company' | 'supplier' }; }

/**
 * Spec 018 · CA-8: login único. Autentica contra la API y pasa la sesión a la app que corresponde
 * (empresa → Business, proveedor → Suppliers) en el fragmento de la URL, que nunca llega a un servidor.
 */
@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, LucideArrowLeft, LucideEye, LucideEyeOff],
  host: { class: 'grid min-h-dvh bg-slate-50 lg:grid-cols-[1.1fr_1fr]' },
  template: `
    <section class="hidden bg-navy-900 px-16 text-white lg:flex lg:flex-col lg:justify-center">
      <a routerLink="/" class="text-7xl font-semibold tracking-tight xl:text-8xl">Sonder</a>
      <p class="mt-5 max-w-md text-lg text-slate-300">Solicitudes, cotizaciones y órdenes de compra en un solo lugar.</p>
    </section>

    <section class="flex items-center justify-center px-6 py-12">
      <div class="w-full max-w-sm">
        <a routerLink="/" class="mb-8 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
          <svg lucideArrowLeft size="16" aria-hidden="true"></svg> Inicio
        </a>
        <div class="rounded-xl border border-slate-200 bg-white p-8">
          <p class="mb-6 text-3xl font-semibold tracking-tight text-primary-700 lg:hidden">Sonder</p>
          <h1 class="text-2xl font-semibold tracking-tight text-navy-900">Inicia sesión</h1>
          <p class="mt-1.5 text-sm text-slate-500">Empresas y proveedores entran aquí. Te llevamos a tu espacio.</p>

          @if (expirada()) { <p class="mt-6 rounded-lg bg-warning-50 px-4 py-3 text-sm text-warning-800" role="status">Tu sesión expiró. Vuelve a iniciar sesión.</p> }
          @if (error()) { <p class="mt-6 rounded-lg bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">{{ error() }}</p> }

          <form (ngSubmit)="submit()" class="mt-8 space-y-5" novalidate>
            <div>
              <label for="email" class="mb-1.5 block text-sm font-medium text-slate-800">Correo electrónico</label>
              <input id="email" name="email" type="email" autocomplete="email" [(ngModel)]="email" placeholder="nombre@empresa.com"
                class="block w-full rounded-lg bg-white px-3 py-2.5 text-sm text-slate-900 ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-600" />
            </div>
            <div>
              <label for="password" class="mb-1.5 block text-sm font-medium text-slate-800">Contraseña</label>
              <div class="relative">
                <input id="password" name="password" [type]="show() ? 'text' : 'password'" autocomplete="current-password" [(ngModel)]="password"
                  class="block w-full rounded-lg bg-white px-3 py-2.5 pr-11 text-sm text-slate-900 ring-1 ring-inset ring-slate-300 focus:outline-none focus:ring-2 focus:ring-primary-600" />
                <button type="button" (click)="show.set(!show())" [attr.aria-label]="show() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                  class="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-400 hover:text-slate-700">
                  @if (show()) { <svg lucideEyeOff size="18"></svg> } @else { <svg lucideEye size="18"></svg> }
                </button>
              </div>
            </div>
            <div class="flex justify-end">
              <a [href]="businessUrl + '/recuperar'" class="text-sm font-medium text-primary-600 hover:text-primary-700">¿Olvidaste tu contraseña?</a>
            </div>
            <button type="submit" [disabled]="loading()"
              class="inline-flex h-11 w-full items-center justify-center rounded-lg bg-primary-600 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60">
              {{ loading() ? 'Entrando…' : 'Iniciar sesión' }}
            </button>
          </form>
          <p class="mt-6 text-center text-sm text-slate-500">¿Eres proveedor y no tienes cuenta?
            <a [href]="suppliersUrl + '/registro'" class="font-medium text-primary-600 hover:text-primary-700">Regístrate gratis</a>
          </p>
        </div>
      </div>
    </section>
  `,
})
export class LoginPage {
  /** Query params que mandan las apps al redirigir aquí. */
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

  protected async submit() {
    this.error.set(null);
    if (!this.email.trim() || !this.password) {
      this.error.set('Escribe tu correo y tu contraseña.');
      return;
    }
    this.loading.set(true);
    try {
      const res = await firstValueFrom(this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, {
        email: this.email.trim(), password: this.password, client: 'web',
      }));
      const target = res.user.type === 'supplier' ? 'suppliers' : 'business';
      const base = target === 'suppliers' ? this.suppliersUrl : this.businessUrl;
      // Solo regresamos a una ruta interna de la misma app que pidió el login.
      const back = this.volver();
      const volver = back?.startsWith('/') && !back.startsWith('//') && (!this.app() || this.app() === target) ? back : '/';
      window.location.replace(`${base}/entrar#${new URLSearchParams({ token: res.token, volver })}`);
    } catch (e) {
      const msg = e instanceof HttpErrorResponse ? (e.error?.errors?.email?.[0] ?? e.error?.message) : null;
      this.error.set(msg ?? 'No pudimos iniciar sesión. Revisa tu conexión e inténtalo de nuevo.');
      this.loading.set(false);
    }
  }
}
