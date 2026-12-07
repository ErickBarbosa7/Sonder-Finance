import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SdButton } from '../components/button';
import { SdCard } from '../components/card';
import { SdField, SdInput } from '../components/field';
import { toApiError } from '../api/errors';
import { AuthStore } from './auth.store';

const MIN_LENGTH = 8; // misma política que la API (spec 031)

/** Specs 047 y 053 · CA-3, CA-4 (Business y Suppliers): quien entra con contraseña temporal crea la suya antes de usar la app. */
@Component({
  selector: 'sd-change-password-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, SdButton, SdCard, SdField, SdInput],
  template: `
    <main class="grid min-h-dvh place-items-center bg-slate-50 p-4">
      <sd-card class="w-full max-w-md">
        <h1 class="text-xl font-semibold text-navy-900">Crea tu contraseña</h1>
        <p class="mt-1 text-sm text-slate-600">Entraste con una contraseña temporal. Crea una propia para continuar.</p>
        <form [formGroup]="form" (ngSubmit)="save()" class="mt-5 space-y-4" novalidate>
          <sd-field label="Contraseña temporal" for="cp-current" [required]="true" [error]="err('current_password')">
            <input sdInput id="cp-current" type="password" formControlName="current_password" autocomplete="current-password" />
          </sd-field>
          <sd-field label="Nueva contraseña" for="cp-new" [required]="true" [error]="err('password')" hint="Mínimo 8 caracteres, con letras y números.">
            <input sdInput id="cp-new" type="password" formControlName="password" autocomplete="new-password" />
          </sd-field>
          <sd-field label="Confirma la nueva contraseña" for="cp-confirm" [required]="true" [error]="err('password_confirmation')">
            <input sdInput id="cp-confirm" type="password" formControlName="password_confirmation" autocomplete="new-password" />
          </sd-field>
          <button sdButton type="submit" class="w-full" [loading]="saving()">Guardar y continuar</button>
        </form>
      </sd-card>
    </main>
  `,
})
export class SdChangePasswordPage {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  protected readonly saving = signal(false);
  protected readonly errors = signal<Record<string, string>>({});
  protected readonly form = inject(FormBuilder).nonNullable.group({ current_password: '', password: '', password_confirmation: '' });

  protected err(field: string) { return this.errors()[field] ?? null; }

  protected async save() {
    const v = this.form.getRawValue();
    const local: Record<string, string> = {};
    if (!v.current_password) local['current_password'] = 'Escribe la contraseña temporal.';
    if (v.password.length < MIN_LENGTH || !/[A-Za-z]/.test(v.password) || !/\d/.test(v.password)) local['password'] = 'Usa al menos 8 caracteres, con letras y números.';
    else if (v.password === v.current_password) local['password'] = 'La nueva contraseña debe ser distinta de la temporal.';
    if (v.password !== v.password_confirmation) local['password_confirmation'] = 'Las contraseñas no coinciden.';
    this.errors.set(local);
    if (Object.keys(local).length) return;

    this.saving.set(true);
    try {
      await this.auth.changePassword(v);
      await this.router.navigateByUrl('/');
    } catch (e) {
      const err = toApiError(e);
      this.errors.set(Object.keys(err.fields).length ? err.fields : { current_password: err.message });
    } finally {
      this.saving.set(false);
    }
  }
}
