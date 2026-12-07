import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { CONNECTION_ERROR, apiMessage } from './access-api';
import { AccountType, SESSION_EXPIRED_MESSAGE, entryUrl } from './access-state';
import { ENTRY_URLS } from './entry-urls';
import { LoginResponse } from 'ui';
import { PasswordField } from './password-field';


/** Paso "Entra a tu cuenta" (spec 029 · CA-1, CA-6). La sesión pasa a la app por el fragmento de la URL. */
@Component({
  selector: 'app-login-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, PasswordField],
  template: `
    @if (expired() && !error()) {
      <p class="mb-5 rounded-xl px-4 py-3 text-sm" style="border: 1px solid var(--as-border-strong); background: var(--as-surface); color: var(--as-text);" role="status">{{ expiredMessage }}</p>
    }
    @if (error()) {
      <p class="mb-5 rounded-xl px-4 py-3 text-sm" style="border: 1px solid rgba(180,50,50,.22); background: rgba(180,50,50,.06); color: var(--as-text);" role="alert">{{ error() }}</p>
    }
    <form (ngSubmit)="submit()" class="space-y-5" novalidate>
      <div>
        <label for="access-email" class="mb-1.5 block text-sm font-medium" style="color: var(--as-text);">Correo electrónico</label>
        <input id="access-email" name="email" type="email" maxlength="160" autocomplete="email" [(ngModel)]="email"
          placeholder="nombre@empresa.com"
          class="sd-input block h-11 w-full px-3.5 text-[15px] transition-all"
          style="background: var(--as-surface); border: 1px solid var(--as-border-strong); border-radius: 8px; color: var(--as-text);" />
      </div>
      <app-password-field inputId="access-password" [(value)]="password" />
      <button type="submit" [disabled]="loading()"
        class="sd-btn-primary mt-3 inline-flex h-12 w-full items-center justify-center text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-60"
        style="background: var(--as-accent); color: var(--as-accent-text); border-radius: 999px;">
        {{ loading() ? 'Entrando…' : 'Entrar a mi cuenta' }}
      </button>
    </form>
  `,
})
export class LoginForm {
  readonly type = input.required<AccountType>();
  readonly volver = input<string>();
  readonly expired = input(false);
  protected readonly expiredMessage = SESSION_EXPIRED_MESSAGE;
  private readonly http = inject(HttpClient);
  protected email = '';
  protected password = signal('');
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async submit() {
    this.error.set(null);
    if (!this.email.trim() || !this.password()) {
      this.error.set('Escribe tu correo y tu contraseña.');
      return;
    }
    this.loading.set(true);
    try {
      const res = await firstValueFrom(this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, {
        email: this.email.trim(), password: this.password(), client: 'web',
      }));
      window.location.replace(entryUrl(res, this.volver(), this.type(), ENTRY_URLS));
    } catch (e) {
      this.error.set(apiMessage(e, CONNECTION_ERROR));
      this.loading.set(false);
    }
  }
}
