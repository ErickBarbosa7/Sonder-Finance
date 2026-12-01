import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { LucideArrowLeft, LucideArrowRight, LucideBuilding2, LucideEye, LucideEyeOff } from '@lucide/angular';
import { AuthAside } from './auth-aside';
import { environment } from '../environments/environment';

const RFC = /^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/i;

/** Spec 019 · CA-1 a CA-3: una empresa crea su cuenta sola y entra directo a Business. */
@Component({
  selector: 'app-signup',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, AuthAside, LucideArrowLeft, LucideArrowRight, LucideBuilding2, LucideEye, LucideEyeOff],
  host: { class: 'grid min-h-dvh bg-white lg:grid-cols-[1fr_1.05fr]' },
  template: `
    <app-auth-aside title="Empieza a comprar con orden." subtitle="Crea la cuenta de tu empresa y haz tu primera compra hoy."
      [steps]="['Crea tu cuenta', 'Invita a tu equipo y a tus proveedores', 'Pide, compara y compra']" />

    <section class="flex items-center justify-center px-6 py-12">
      <div class="w-full max-w-md">
        <div class="mb-8 flex items-center justify-between">
          <a routerLink="/" class="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
            <svg lucideArrowLeft size="16" aria-hidden="true"></svg> Inicio
          </a>
          <p class="text-sm text-slate-500">¿Ya tienes cuenta? <a routerLink="/iniciar-sesion" class="font-medium text-primary-600 hover:text-primary-700">Inicia sesión</a></p>
        </div>

        <p class="mb-2 text-3xl font-semibold tracking-tight text-primary-700 lg:hidden">Sonder</p>
        <h1 class="text-3xl font-semibold tracking-tight text-navy-900">Crea la cuenta de tu empresa</h1>
        <p class="mt-2 text-slate-500">Toma un minuto. Sin tarjeta.</p>

        <!-- Progreso -->
        <ol class="mt-8 grid grid-cols-2 gap-3" aria-label="Pasos">
          @for (p of ['Tu empresa', 'Tu cuenta']; track p; let i = $index) {
            <li [attr.aria-current]="step() === i + 1 ? 'step' : null">
              <div class="h-1.5 rounded-full transition-colors" [class]="step() > i ? 'bg-primary-600' : 'bg-slate-200'"></div>
              <p class="mt-2 text-xs font-medium" [class]="step() > i ? 'text-primary-700' : 'text-slate-400'">Paso {{ i + 1 }} · {{ p }}</p>
            </li>
          }
        </ol>

        @if (error()) { <p class="mt-6 rounded-xl bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">{{ error() }}</p> }

        <form (ngSubmit)="next()" class="mt-8" novalidate>
          @if (step() === 1) {
            <div class="space-y-5">
              <div>
                <label for="company" class="mb-1.5 block text-sm font-medium text-slate-800">Nombre de la empresa</label>
                <div class="relative">
                  <svg lucideBuilding2 size="18" class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true"></svg>
                  <input id="company" name="company" [(ngModel)]="company" autocomplete="organization" placeholder="Ej. Cafetería La Esquina" [class]="input + ' pl-11'" [attr.aria-invalid]="!!err('company.name')" />
                </div>
                @if (err('company.name')) { <p class="mt-1.5 text-sm text-danger-600">{{ err('company.name') }}</p> }
              </div>
              <div>
                <label for="rfc" class="mb-1.5 block text-sm font-medium text-slate-800">RFC <span class="font-normal text-slate-400">· opcional</span></label>
                <input id="rfc" name="rfc" [(ngModel)]="rfc" maxlength="13" placeholder="12 o 13 caracteres" [class]="input + ' uppercase placeholder:normal-case'" [attr.aria-invalid]="!!err('company.rfc')" />
                @if (err('company.rfc')) { <p class="mt-1.5 text-sm text-danger-600">{{ err('company.rfc') }}</p> }
                @else { <p class="mt-1.5 text-sm text-slate-500">Lo puedes agregar después.</p> }
              </div>
            </div>
          } @else {
            <div class="space-y-5">
              <div>
                <label for="name" class="mb-1.5 block text-sm font-medium text-slate-800">Tu nombre</label>
                <input id="name" name="name" [(ngModel)]="name" autocomplete="name" placeholder="Nombre y apellido" [class]="input" [attr.aria-invalid]="!!err('user.name')" />
                @if (err('user.name')) { <p class="mt-1.5 text-sm text-danger-600">{{ err('user.name') }}</p> }
              </div>
              <div>
                <label for="email" class="mb-1.5 block text-sm font-medium text-slate-800">Correo de trabajo</label>
                <input id="email" name="email" type="email" [(ngModel)]="email" autocomplete="email" placeholder="nombre@empresa.com" [class]="input" [attr.aria-invalid]="!!err('user.email')" />
                @if (err('user.email')) {
                  <p class="mt-1.5 text-sm text-danger-600">{{ err('user.email') }}
                    @if (err('user.email')?.includes('Inicia sesión')) { <a routerLink="/iniciar-sesion" class="font-medium underline">Ir a iniciar sesión</a> }
                  </p>
                }
              </div>
              <div>
                <label for="password" class="mb-1.5 block text-sm font-medium text-slate-800">Contraseña</label>
                <div class="relative">
                  <input id="password" name="password" [type]="show() ? 'text' : 'password'" [(ngModel)]="password" (ngModelChange)="touch()" autocomplete="new-password"
                    placeholder="Mínimo 8 caracteres" [class]="input + ' pr-11'" [attr.aria-invalid]="!!err('user.password')" />
                  <button type="button" (click)="show.set(!show())" [attr.aria-label]="show() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                    class="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-400 hover:text-slate-700">
                    @if (show()) { <svg lucideEyeOff size="18"></svg> } @else { <svg lucideEye size="18"></svg> }
                  </button>
                </div>
                <div class="mt-2 grid grid-cols-4 gap-1.5" aria-hidden="true">
                  @for (i of [1, 2, 3, 4]; track i) {
                    <span class="h-1 rounded-full transition-colors" [class]="strength() >= i ? strengthColor() : 'bg-slate-200'"></span>
                  }
                </div>
                <p class="mt-1.5 text-sm" [class]="err('user.password') ? 'text-danger-600' : 'text-slate-500'">{{ err('user.password') ?? strengthLabel() }}</p>
              </div>
            </div>
          }

          <div class="mt-8 flex gap-3">
            @if (step() === 2) {
              <button type="button" (click)="step.set(1)" class="inline-flex h-12 items-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Atrás</button>
            }
            <button type="submit" [disabled]="loading()"
              class="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary-600 text-sm font-semibold text-white shadow-sm shadow-primary-600/20 hover:bg-primary-700 disabled:opacity-60">
              {{ step() === 1 ? 'Continuar' : loading() ? 'Creando tu cuenta…' : 'Crear cuenta' }}
              @if (!loading()) { <svg lucideArrowRight size="17" aria-hidden="true"></svg> }
            </button>
          </div>
        </form>

        <p class="mt-8 text-center text-sm text-slate-500">¿Eres proveedor? <a [href]="suppliersUrl + '/registro'" class="font-medium text-primary-600 hover:text-primary-700">Regístrate gratis aquí</a></p>
      </div>
    </section>
  `,
})
export class SignupPage {
  private readonly http = inject(HttpClient);
  protected readonly suppliersUrl = environment.suppliersUrl;
  protected readonly input = 'block h-12 w-full rounded-xl bg-white px-3.5 text-[15px] text-slate-900 ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-600 aria-invalid:ring-danger-600';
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
    return [p.length >= 8, /[a-z]/i.test(p) && /\d/.test(p), p.length >= 12, /[^a-z\d]/i.test(p)].filter(Boolean).length;
  });
  protected readonly strengthColor = computed(() => ['bg-danger-600', 'bg-danger-600', 'bg-warning-500', 'bg-primary-600', 'bg-success-600'][this.strength()]);
  protected readonly strengthLabel = computed(() =>
    ['Mínimo 8 caracteres, con letras y números.', 'Muy débil.', 'Puede mejorar: agrega números o más caracteres.', 'Buena contraseña.', 'Excelente contraseña.'][this.password ? this.strength() : 0]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly errors = signal<Record<string, string>>({});

  protected err(k: string) { return this.errors()[k] ?? null; }
  protected touch() { this.version.update((v) => v + 1); }

  protected next() {
    if (this.step() === 2) { void this.submit(); return; }
    const local: Record<string, string> = {};
    if (!this.company.trim()) local['company.name'] = 'Escribe el nombre de tu empresa.';
    if (this.rfc.trim() && !RFC.test(this.rfc.trim())) local['company.rfc'] = 'El RFC no tiene un formato válido.';
    this.errors.set(local);
    if (!Object.keys(local).length) this.step.set(2);
  }

  private async submit() {
    const local: Record<string, string> = {};
    if (!this.company.trim()) local['company.name'] = 'Escribe el nombre de tu empresa.';
    if (this.rfc.trim() && !RFC.test(this.rfc.trim())) local['company.rfc'] = 'El RFC no tiene un formato válido.';
    if (!this.name.trim()) local['user.name'] = 'Escribe tu nombre.';
    if (!/^\S+@\S+\.\S+$/.test(this.email.trim())) local['user.email'] = 'Escribe un correo válido.';
    if (this.password.length < 8) local['user.password'] = 'La contraseña debe tener al menos 8 caracteres.';
    else if (this.password !== this.password2) local['user.password'] = 'Las contraseñas no coinciden.';
    this.errors.set(local);
    this.error.set(null);
    if (Object.keys(local).length) return;

    this.loading.set(true);
    try {
      const res = await firstValueFrom(this.http.post<{ token: string }>(`${environment.apiUrl}/company/register`, {
        company: { name: this.company.trim(), rfc: this.rfc.trim().toUpperCase() || null },
        user: { name: this.name.trim(), email: this.email.trim(), password: this.password, password_confirmation: this.password2 },
      }));
      window.location.replace(`${environment.businessUrl}/entrar#${new URLSearchParams({ token: res.token, volver: '/inicio' })}`);
    } catch (e) {
      if (e instanceof HttpErrorResponse && e.status === 422) {
        if (Object.keys(e.error?.errors ?? {}).some((k) => k.startsWith('company.'))) this.step.set(1);
        this.errors.set(Object.fromEntries(Object.entries(e.error?.errors ?? {}).map(([k, v]) => [k, (v as string[])[0] ?? ''])));
      } else if (e instanceof HttpErrorResponse && e.status === 429) {
        this.error.set('Demasiados intentos. Espera un minuto e inténtalo de nuevo.');
      } else {
        this.error.set('No pudimos crear tu cuenta. Revisa tu conexión e inténtalo de nuevo.');
      }
      this.loading.set(false);
    }
  }
}
