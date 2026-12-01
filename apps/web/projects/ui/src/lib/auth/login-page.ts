import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideEye, LucideEyeOff } from '@lucide/angular';
import { SdButton } from '../components/button';
import { SdField, SdInput } from '../components/field';
import { toApiError } from '../api/errors';
import { AuthStore } from './auth.store';
import { SdAuthLayout } from './auth-layout';

@Component({
  selector: 'sd-login-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, SdAuthLayout, SdButton, SdField, SdInput, LucideEye, LucideEyeOff],
  template: `
    <sd-auth-layout [product]="product()" [headline]="headline()" [tagline]="tagline()">
      <h1 class="text-2xl font-semibold tracking-tight text-navy-900">Inicia sesión</h1>
      <p class="mt-1.5 text-sm text-slate-500">Entra con tu correo de trabajo.</p>

      @if (expired()) {
        <p class="mt-6 rounded-lg bg-warning-50 px-4 py-3 text-sm text-warning-800" role="status">Tu sesión expiró. Vuelve a iniciar sesión.</p>
      }
      @if (error()) {
        <p class="mt-6 rounded-lg bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">{{ error() }}</p>
      }

      <form [formGroup]="form" (ngSubmit)="submit()" class="mt-8 space-y-5" novalidate>
        <sd-field label="Correo electrónico" for="email" [error]="fieldError('email')">
          <input sdInput id="email" type="email" formControlName="email" autocomplete="email" placeholder="nombre@empresa.com"
            [attr.aria-invalid]="!!fieldError('email')" />
        </sd-field>

        <sd-field label="Contraseña" for="password" [error]="fieldError('password')">
          <div class="relative">
            <input sdInput id="password" [type]="showPassword() ? 'text' : 'password'" formControlName="password"
              autocomplete="current-password" class="pr-11" [attr.aria-invalid]="!!fieldError('password')" />
            <button type="button" (click)="showPassword.set(!showPassword())"
              class="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-400 hover:text-slate-700"
              [attr.aria-label]="showPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'">
              @if (showPassword()) { <svg lucideEyeOff size="18"></svg> } @else { <svg lucideEye size="18"></svg> }
            </button>
          </div>
        </sd-field>

        <div class="flex justify-end">
          <a routerLink="/recuperar" class="text-sm font-medium text-primary-600 hover:text-primary-700">¿Olvidaste tu contraseña?</a>
        </div>

        <button sdButton type="submit" size="lg" class="w-full" [loading]="loading()">Iniciar sesión</button>
      </form>
      <ng-content />
    </sd-auth-layout>
  `,
})
export class SdLoginPage {
  readonly product = input.required<string>();
  readonly headline = input('Todas tus compras, en un solo lugar.');
  readonly tagline = input('Solicitudes, cotizaciones y órdenes de compra con trazabilidad completa.');
  /** Query params (withComponentInputBinding). */
  readonly volver = input<string>();
  readonly expirada = input<string>();

  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly serverFields = signal<Record<string, string>>({});
  protected readonly showPassword = signal(false);
  protected readonly submitted = signal(false);
  protected expired = () => !!this.expirada() && !this.error();

  protected fieldError(name: 'email' | 'password'): string | null {
    const c = this.form.controls[name];
    if (this.serverFields()[name]) return this.serverFields()[name]!;
    if (!(c.touched || this.submitted()) || c.valid) return null;
    if (c.hasError('required')) return name === 'email' ? 'Escribe tu correo.' : 'Escribe tu contraseña.';
    return 'Escribe un correo válido.';
  }

  async submit(): Promise<void> {
    this.submitted.set(true);
    this.serverFields.set({});
    this.error.set(null);
    if (this.form.invalid) return;

    this.loading.set(true);
    try {
      const { email, password } = this.form.getRawValue();
      await this.auth.login(email, password);
      await this.router.navigateByUrl(this.volver() ?? '/');
    } catch (e) {
      const err = toApiError(e);
      // Credenciales incorrectas: mensaje general, sin marcar campo.
      this.error.set(err.fields['email'] ?? err.message);
    } finally {
      this.loading.set(false);
    }
  }
}
