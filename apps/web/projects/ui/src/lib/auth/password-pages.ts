import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SdButton } from '../components/button';
import { SdField, SdInput } from '../components/field';
import { toApiError } from '../api/errors';
import { AuthStore } from './auth.store';
import { SdAuthLayout } from './auth-layout';

@Component({
  selector: 'sd-forgot-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, SdAuthLayout, SdButton, SdField, SdInput],
  template: `
    <sd-auth-layout [product]="product()">
      <h1 class="text-2xl font-semibold tracking-tight text-navy-900">Recupera tu acceso</h1>
      <p class="mt-1.5 text-sm text-slate-500">Te enviaremos un enlace para crear una nueva contraseña.</p>

      @if (sent()) {
        <p class="mt-8 rounded-lg bg-success-50 px-4 py-3 text-sm text-success-800" role="status">{{ sent() }}</p>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" class="mt-8 space-y-5" novalidate>
          <sd-field label="Correo electrónico" for="email" [error]="error()">
            <input sdInput id="email" type="email" formControlName="email" autocomplete="email" />
          </sd-field>
          <button sdButton type="submit" size="lg" class="w-full" [loading]="loading()">Enviar enlace</button>
        </form>
      }
      <a routerLink="/login" class="mt-6 inline-block text-sm font-medium text-primary-600 hover:text-primary-700">← Volver a iniciar sesión</a>
    </sd-auth-layout>
  `,
})
export class SdForgotPage {
  readonly product = input.required<string>();
  private readonly auth = inject(AuthStore);
  protected readonly form = inject(FormBuilder).nonNullable.group({ email: ['', [Validators.required, Validators.email]] });
  protected readonly loading = signal(false);
  protected readonly sent = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  async submit(): Promise<void> {
    if (this.form.invalid) {
      this.error.set('Escribe un correo válido.');
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    try {
      this.sent.set((await this.auth.forgotPassword(this.form.getRawValue().email)).message);
    } catch (e) {
      this.error.set(toApiError(e).message);
    } finally {
      this.loading.set(false);
    }
  }
}

@Component({
  selector: 'sd-reset-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, SdAuthLayout, SdButton, SdField, SdInput],
  template: `
    <sd-auth-layout [product]="product()">
      <h1 class="text-2xl font-semibold tracking-tight text-navy-900">{{ invite() ? 'Crea tu contraseña' : 'Nueva contraseña' }}</h1>
      <p class="mt-1.5 text-sm text-slate-500">Para <strong class="text-slate-700">{{ email() }}</strong></p>

      @if (done()) {
        <p class="mt-8 rounded-lg bg-success-50 px-4 py-3 text-sm text-success-800" role="status">{{ done() }}</p>
        <a sdButton routerLink="/login" size="lg" class="mt-6 w-full">Iniciar sesión</a>
      } @else {
        @if (error()) { <p class="mt-6 rounded-lg bg-danger-50 px-4 py-3 text-sm text-danger-800" role="alert">{{ error() }}</p> }
        <form [formGroup]="form" (ngSubmit)="submit()" class="mt-8 space-y-5" novalidate>
          <sd-field label="Contraseña" for="password" hint="Mínimo 8 caracteres, con letras y números." [error]="fields()['password']">
            <input sdInput id="password" type="password" formControlName="password" autocomplete="new-password" />
          </sd-field>
          <sd-field label="Confirmar contraseña" for="password_confirmation">
            <input sdInput id="password_confirmation" type="password" formControlName="password_confirmation" autocomplete="new-password" />
          </sd-field>
          <button sdButton type="submit" size="lg" class="w-full" [loading]="loading()">Guardar contraseña</button>
        </form>
      }
    </sd-auth-layout>
  `,
})
export class SdResetPage {
  readonly product = input.required<string>();
  readonly token = input('');
  readonly email = input('');
  readonly invite = input<string>();
  /** 012 · CA-9: a dónde llevarlo después de crear la contraseña (entra solo). */
  readonly volver = input<string>();

  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8)]],
    password_confirmation: ['', Validators.required],
  });
  protected readonly loading = signal(false);
  protected readonly done = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly fields = signal<Record<string, string>>({});

  async submit(): Promise<void> {
    const v = this.form.getRawValue();
    if (v.password !== v.password_confirmation) {
      this.fields.set({ password: 'Las contraseñas no coinciden.' });
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.fields.set({});
    try {
      const res = await this.auth.resetPassword({ ...v, token: this.token(), email: this.email() });
      const to = this.volver();
      if (to?.startsWith('/')) {
        await this.auth.login(this.email(), v.password);
        await this.router.navigateByUrl(to);
        return;
      }
      this.done.set(res.message);
    } catch (e) {
      const err = toApiError(e);
      this.fields.set(err.fields);
      this.error.set(err.fields['email'] ?? (Object.keys(err.fields).length ? null : err.message));
    } finally {
      this.loading.set(false);
    }
  }
}
