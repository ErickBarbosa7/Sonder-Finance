import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { CONNECTION_ERROR, apiMessage } from './access-api';
import { AccountType, handoffUrl, safeReturnPath } from './access-state';
import { PasswordField } from './password-field';

interface LoginResponse { token: string; user: { type: 'company' | 'supplier' } }

/** Paso "Elige una contraseña nueva" (spec 029 · CA-5). Con `volver`, entra solo (012 · CA-9). */
@Component({
  selector: 'app-reset-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PasswordField],
  template: `
    @if (done()) {
      <p class="rounded-xl px-4 py-3 text-sm" style="border: 1px solid var(--as-border); background: var(--as-surface); color: var(--as-text);" role="status">{{ done() }}</p>
      <button type="button" (click)="signIn.emit()"
        class="sd-btn-primary mt-5 inline-flex h-12 w-full items-center justify-center text-sm font-semibold transition-all"
        style="background: var(--as-accent); color: var(--as-accent-text); border-radius: 999px;">Entrar a mi cuenta</button>
    } @else {
      <p class="mb-5 text-sm" style="color: var(--as-text-secondary);">Para <strong style="color: var(--as-text);">{{ email() }}</strong></p>
      @if (error()) {
        <p class="mb-5 rounded-xl px-4 py-3 text-sm" style="border: 1px solid rgba(180,50,50,.22); background: rgba(180,50,50,.06); color: var(--as-text);" role="alert">{{ error() }}</p>
      }
      <form (submit)="submit($event)" class="space-y-5" novalidate>
        <app-password-field inputId="reset-password" label="Contraseña nueva" autocomplete="new-password" hint="Mínimo 8 caracteres, con letras y números." [(value)]="password" [error]="fieldError()" />
        <app-password-field inputId="reset-confirm" label="Repite la contraseña" autocomplete="new-password" [(value)]="confirm" />
        <button type="submit" [disabled]="loading()"
          class="sd-btn-primary mt-3 inline-flex h-12 w-full items-center justify-center text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-60"
          style="background: var(--as-accent); color: var(--as-accent-text); border-radius: 999px;">
          {{ loading() ? 'Guardando…' : 'Guardar contraseña' }}
        </button>
      </form>
    }
  `,
})
export class ResetForm {
  readonly token = input.required<string>();
  readonly email = input.required<string>();
  readonly type = input.required<AccountType>();
  readonly volver = input<string>();
  readonly signIn = output<void>();
  private readonly http = inject(HttpClient);
  protected readonly password = signal('');
  protected readonly confirm = signal('');
  protected readonly loading = signal(false);
  protected readonly done = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly fieldError = signal<string | null>(null);

  protected async submit(e: Event) {
    e.preventDefault();
    this.error.set(null);
    this.fieldError.set(null);
    if (this.password().length < 8) { this.fieldError.set('Usa al menos 8 caracteres.'); return; }
    if (this.password() !== this.confirm()) { this.fieldError.set('Las contraseñas no coinciden.'); return; }
    this.loading.set(true);
    try {
      const res = await firstValueFrom(this.http.post<{ message: string }>(`${environment.apiUrl}/auth/reset-password`, {
        token: this.token(), email: this.email(), password: this.password(), password_confirmation: this.confirm(),
      }));
      const back = this.volver();
      if (back?.startsWith('/')) { await this.enter(back); return; }
      this.done.set(res.message);
    } catch (err) {
      this.error.set(apiMessage(err, CONNECTION_ERROR));
    } finally {
      this.loading.set(false);
    }
  }

  private async enter(back: string) {
    const res = await firstValueFrom(this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, {
      email: this.email(), password: this.password(), client: 'web',
    }));
    const target: AccountType = res.user.type === 'supplier' ? 'suppliers' : 'business';
    const base = target === 'suppliers' ? environment.suppliersUrl : environment.businessUrl;
    window.location.replace(handoffUrl(base, res.token, safeReturnPath(back, this.type(), target)));
  }
}
