import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { LucideArrowLeft, LucideArrowRight, LucideEye, LucideEyeOff } from '@lucide/angular';
import { AuthAside } from './auth-aside';
import { environment } from '../environments/environment';

const RFC = /^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/i;
const PHRASE = 'Solicitudes, cotizaciones y órdenes de compra en un solo lugar.';

/** Specs 019 y 020 · CA-1 a CA-3: una empresa crea su cuenta sola y entra a Business. */
@Component({
  selector: 'app-signup',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    RouterLink,
    AuthAside,
    LucideArrowLeft,
    LucideArrowRight,
    LucideEye,
    LucideEyeOff,
  ],
  host: {
    class: 'grid min-h-dvh lg:grid-cols-[0.95fr_1fr]',
    style: 'background: var(--as-bg);',
  },
  template: `
    <app-auth-aside
      appLabel="Empresas"
      [subtitle]="phrase"
      [steps]="[
        'Crea tu cuenta',
        'Invita a tu equipo y a tus proveedores',
        'Pide, compara y compra',
      ]"
    />

    <section
      class="flex items-center justify-center px-5 py-10 sm:px-8"
      style="background: var(--as-bg);"
    >
      <div class="w-full max-w-[26rem]">
        <a
          routerLink="/"
          class="mb-8 inline-flex items-center gap-1.5 text-sm font-medium transition-colors sd-link"
          style="color: var(--as-text-secondary);"
        >
          <svg lucideArrowLeft size="14" aria-hidden="true"></svg> Inicio
        </a>

        <div class="mb-8 lg:hidden">
          <p
            class="font-bold"
            style="color: var(--as-text); font-size: clamp(2rem,6vw,2.5rem); letter-spacing: -0.04em; line-height: 0.99;"
          >Sonder</p>
          <p class="mt-2 text-sm leading-relaxed" style="color: var(--as-text-secondary);">{{ phrase }}</p>
        </div>

        <div
          class="p-7 sm:p-9"
          style="background: var(--as-card); border: 1px solid var(--as-border); border-radius: 12px; box-shadow: var(--as-shadow);"
        >
          <h1
            class="font-bold text-balance"
            style="color: var(--as-text); font-size: 1.5rem; letter-spacing: -0.03em; line-height: 1.2;"
          >
            Crea la cuenta de tu empresa
          </h1>
          <p class="mt-1.5 text-sm" style="color: var(--as-text-secondary);">Toma un minuto. Sin tarjeta.</p>

          <ol class="mt-7 grid grid-cols-2 gap-4" aria-label="Pasos">
            @for (p of ['Tu empresa', 'Tu cuenta']; track p; let i = $index) {
              <li [attr.aria-current]="step() === i + 1 ? 'step' : null">
                <div
                  class="h-1 rounded-full transition-colors"
                  [style.background]="step() > i ? 'var(--as-accent)' : 'var(--as-surface-elevated)'"
                ></div>
                <p
                  class="mt-2 text-xs font-medium transition-colors"
                  [style.color]="step() > i ? 'var(--as-accent)' : 'var(--as-text-secondary)'"
                >
                  Paso {{ i + 1 }} · {{ p }}
                </p>
              </li>
            }
          </ol>

          @if (error()) {
            <p
              class="mt-6 rounded-xl px-4 py-3 text-sm"
              style="border: 1px solid rgba(180,50,50,.22); background: rgba(180,50,50,.06); color: var(--as-text);"
              role="alert"
            >
              {{ error() }}
            </p>
          }

          <form (ngSubmit)="next()" class="mt-7" novalidate>
            @if (step() === 1) {
              <div class="space-y-5">
                <div>
                  <label
                    for="company"
                    class="mb-1.5 block text-sm font-medium"
                    style="color: var(--as-text);"
                  >Nombre de la empresa</label>
                  <input
                    id="company"
                    name="company"
                    [(ngModel)]="company"
                    autocomplete="organization"
                    placeholder="Ej. Cafetería La Esquina"
                    [class]="input"
                    [attr.aria-invalid]="!!err('company.name')"
                  />
                  @if (err('company.name')) {
                    <p class="mt-1.5 text-sm text-danger-600">{{ err('company.name') }}</p>
                  }
                </div>
                <div>
                  <label
                    for="rfc"
                    class="mb-1.5 block text-sm font-medium"
                    style="color: var(--as-text);"
                  >RFC <span class="font-normal" style="color: var(--as-text-secondary);">· opcional</span></label>
                  <input
                    id="rfc"
                    name="rfc"
                    [(ngModel)]="rfc"
                    maxlength="13"
                    placeholder="12 o 13 caracteres"
                    [class]="input + ' uppercase placeholder:normal-case'"
                    [attr.aria-invalid]="!!err('company.rfc')"
                  />
                  @if (err('company.rfc')) {
                    <p class="mt-1.5 text-sm text-danger-600">{{ err('company.rfc') }}</p>
                  } @else {
                    <p class="mt-1.5 text-sm" style="color: var(--as-text-secondary);">Lo puedes agregar después.</p>
                  }
                </div>
              </div>
            } @else {
              <div class="space-y-5">
                <div>
                  <label
                    for="name"
                    class="mb-1.5 block text-sm font-medium"
                    style="color: var(--as-text);"
                  >Tu nombre</label>
                  <input
                    id="name"
                    name="name"
                    [(ngModel)]="name"
                    autocomplete="name"
                    placeholder="Nombre y apellido"
                    [class]="input"
                    [attr.aria-invalid]="!!err('user.name')"
                  />
                  @if (err('user.name')) {
                    <p class="mt-1.5 text-sm text-danger-600">{{ err('user.name') }}</p>
                  }
                </div>
                <div>
                  <label
                    for="email"
                    class="mb-1.5 block text-sm font-medium"
                    style="color: var(--as-text);"
                  >Correo de trabajo</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    [(ngModel)]="email"
                    autocomplete="email"
                    placeholder="nombre@empresa.com"
                    [class]="input"
                    [attr.aria-invalid]="!!err('user.email')"
                  />
                  @if (err('user.email')) {
                    <p class="mt-1.5 text-sm text-danger-600">
                      {{ err('user.email') }}
                      @if (err('user.email')?.includes('Inicia sesión')) {
                        <a routerLink="/iniciar-sesion" class="font-medium underline"
                          >Ir a iniciar sesión</a
                        >
                      }
                    </p>
                  }
                </div>
                <div>
                  <label
                    for="password"
                    class="mb-1.5 block text-sm font-medium"
                    style="color: var(--as-text);"
                  >Contraseña</label>
                  <div class="relative">
                    <input
                      id="password"
                      name="password"
                      [type]="show() ? 'text' : 'password'"
                      [(ngModel)]="password"
                      (ngModelChange)="touch()"
                      autocomplete="new-password"
                      placeholder="Mínimo 8 caracteres"
                      [class]="input + ' pr-11'"
                      [attr.aria-invalid]="!!err('user.password')"
                    />
                    <button
                      type="button"
                      (click)="show.set(!show())"
                      [attr.aria-label]="show() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                      class="absolute inset-y-0 right-0 grid w-11 place-items-center transition-colors"
                      style="color: var(--as-text-secondary);"
                    >
                      @if (show()) {
                        <svg lucideEyeOff size="18"></svg>
                      } @else {
                        <svg lucideEye size="18"></svg>
                      }
                    </button>
                  </div>
                  <div class="mt-2 grid grid-cols-4 gap-1.5" aria-hidden="true">
                    @for (i of [1, 2, 3, 4]; track i) {
                      <span
                        class="h-1 rounded-full transition-colors"
                        [class]="strength() >= i ? strengthColor() : ''"
                        [style.background]="strength() < i ? 'var(--as-surface-elevated)' : null"
                      ></span>
                    }
                  </div>
                  <p
                    class="mt-1.5 text-sm"
                    [class]="err('user.password') ? 'text-danger-600' : ''"
                    [style.color]="err('user.password') ? null : 'var(--as-text-secondary)'"
                  >
                    {{ err('user.password') ?? strengthLabel() }}
                  </p>
                </div>
                <div>
                  <label
                    for="password2"
                    class="mb-1.5 block text-sm font-medium"
                    style="color: var(--as-text);"
                  >Confirmar contraseña</label>
                  <div class="relative">
                    <input
                      id="password2"
                      name="password2"
                      [type]="show() ? 'text' : 'password'"
                      [(ngModel)]="password2"
                      autocomplete="new-password"
                      placeholder="Repite tu contraseña"
                      [class]="input + ' pr-11'"
                    />
                  </div>
                  @if (confirmationError()) {
                    <p class="mt-1.5 text-sm text-danger-600">{{ confirmationError() }}</p>
                  }
                </div>
              </div>
            }

            <div class="mt-7 flex gap-3">
              @if (step() === 2) {
                <button
                  type="button"
                  (click)="step.set(1)"
                  class="sd-btn-ghost inline-flex h-11 items-center px-5 text-sm font-semibold transition-all"
                  style="border: 1px solid var(--as-border-strong); border-radius: 999px; color: var(--as-text); background: transparent;"
                >
                  Atrás
                </button>
              }
              <button
                type="submit"
                [disabled]="loading()"
                class="sd-btn-primary inline-flex h-11 flex-1 items-center justify-center gap-2 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-60"
                style="background: var(--as-accent); color: var(--as-accent-text); border-radius: 999px;"
              >
                {{ step() === 1 ? 'Continuar' : loading() ? 'Creando tu cuenta…' : 'Crear cuenta' }}
                @if (!loading()) {
                  <svg lucideArrowRight size="17" aria-hidden="true"></svg>
                }
              </button>
            </div>
          </form>
        </div>

        <p class="mt-6 text-center text-sm" style="color: var(--as-text-secondary);">
          ¿Eres proveedor?
          <a
            [href]="suppliersUrl + '/registro'"
            class="font-medium sd-link"
            style="color: var(--as-accent);"
            >Regístrate gratis aquí</a
          >
        </p>
      </div>
    </section>
  `,
})
export class SignupPage {
  private readonly http = inject(HttpClient);
  protected readonly suppliersUrl = environment.suppliersUrl;
  protected readonly phrase = PHRASE;
  protected readonly input = 'sd-input block h-11 w-full px-3.5 text-[15px] transition-all';
  protected company = '';
  protected rfc = '';
  protected name = '';
  protected email = '';
  protected password = '';
  protected password2 = '';
  protected readonly step = signal(1);
  protected readonly show = signal(false);
  private readonly version = signal(0);
  protected readonly strength = computed(() => {
    this.version();
    const p = this.password;
    return [
      p.length >= 8,
      /[a-z]/i.test(p) && /\d/.test(p),
      p.length >= 12,
      /[^a-z\d]/i.test(p),
    ].filter(Boolean).length;
  });
  protected readonly strengthColor = computed(
    () =>
      ['bg-danger-600', 'bg-danger-600', 'bg-warning-500', 'bg-primary-600', 'bg-success-600'][
        this.strength()
      ],
  );
  protected readonly strengthLabel = computed(
    () =>
      [
        'Mínimo 8 caracteres, con letras y números.',
        'Muy débil.',
        'Puede mejorar: agrega números o más caracteres.',
        'Buena contraseña.',
        'Excelente contraseña.',
      ][this.password ? this.strength() : 0],
  );
  protected readonly confirmationError = computed(() => {
    this.version();
    return this.password2 && this.password !== this.password2
      ? 'Las contraseñas no coinciden.'
      : null;
  });
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly errors = signal<Record<string, string>>({});

  protected err(k: string) {
    return this.errors()[k] ?? null;
  }
  protected touch() {
    this.version.update((v) => v + 1);
  }

  protected next() {
    if (this.step() === 2) {
      void this.submit();
      return;
    }
    const local: Record<string, string> = {};
    if (!this.company.trim()) local['company.name'] = 'Escribe el nombre de tu empresa.';
    if (this.rfc.trim() && !RFC.test(this.rfc.trim()))
      local['company.rfc'] = 'El RFC no tiene un formato válido.';
    this.errors.set(local);
    if (!Object.keys(local).length) this.step.set(2);
  }

  private async submit() {
    const local: Record<string, string> = {};
    if (!this.company.trim()) local['company.name'] = 'Escribe el nombre de tu empresa.';
    if (this.rfc.trim() && !RFC.test(this.rfc.trim()))
      local['company.rfc'] = 'El RFC no tiene un formato válido.';
    if (!this.name.trim()) local['user.name'] = 'Escribe tu nombre.';
    if (!/^\S+@\S+\.\S+$/.test(this.email.trim()))
      local['user.email'] = 'Escribe un correo válido.';
    if (this.password.length < 8)
      local['user.password'] = 'La contraseña debe tener al menos 8 caracteres.';
    else if (this.password !== this.password2)
      local['user.password'] = 'Las contraseñas no coinciden.';
    this.errors.set(local);
    this.error.set(null);
    if (Object.keys(local).length) return;

    this.loading.set(true);
    try {
      const res = await firstValueFrom(
        this.http.post<{ token: string }>(`${environment.apiUrl}/company/register`, {
          company: { name: this.company.trim(), rfc: this.rfc.trim().toUpperCase() || null },
          user: {
            name: this.name.trim(),
            email: this.email.trim(),
            password: this.password,
            password_confirmation: this.password2,
          },
        }),
      );
      window.location.replace(
        `${environment.businessUrl}/entrar#${new URLSearchParams({ token: res.token, volver: '/inicio' })}`,
      );
    } catch (e) {
      if (e instanceof HttpErrorResponse && e.status === 422) {
        if (Object.keys(e.error?.errors ?? {}).some((k) => k.startsWith('company.')))
          this.step.set(1);
        this.errors.set(
          Object.fromEntries(
            Object.entries(e.error?.errors ?? {}).map(([k, v]) => [k, (v as string[])[0] ?? '']),
          ),
        );
      } else if (e instanceof HttpErrorResponse && e.status === 429) {
        this.error.set('Demasiados intentos. Espera un minuto e inténtalo de nuevo.');
      } else {
        this.error.set('No pudimos crear tu cuenta. Revisa tu conexión e inténtalo de nuevo.');
      }
    } finally {
      this.loading.set(false);
    }
  }
}
