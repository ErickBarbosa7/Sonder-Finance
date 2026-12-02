import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { CONNECTION_ERROR, apiMessage } from './access-api';

/** Paso "Recupera tu acceso" (spec 029 · CA-5). */
@Component({
  selector: 'app-forgot-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    @if (sent()) {
      <p class="rounded-xl px-4 py-3 text-sm" style="border: 1px solid var(--as-border); background: var(--as-surface); color: var(--as-text);" role="status">{{ sent() }}</p>
    } @else {
      @if (error()) {
        <p class="mb-5 rounded-xl px-4 py-3 text-sm" style="border: 1px solid rgba(180,50,50,.22); background: rgba(180,50,50,.06); color: var(--as-text);" role="alert">{{ error() }}</p>
      }
      <form (ngSubmit)="submit()" class="space-y-5" novalidate>
        <div>
          <label for="forgot-email" class="mb-1.5 block text-sm font-medium" style="color: var(--as-text);">Correo de tu cuenta</label>
          <input id="forgot-email" name="email" type="email" maxlength="160" autocomplete="email" [(ngModel)]="email" placeholder="nombre@empresa.com"
            class="sd-input block h-11 w-full px-3.5 text-[15px] transition-all"
            style="background: var(--as-surface); border: 1px solid var(--as-border-strong); border-radius: 8px; color: var(--as-text);" />
        </div>
        <button type="submit" [disabled]="loading()"
          class="sd-btn-primary mt-3 inline-flex h-12 w-full items-center justify-center text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-60"
          style="background: var(--as-accent); color: var(--as-accent-text); border-radius: 999px;">
          {{ loading() ? 'Enviando…' : 'Enviarme el enlace' }}
        </button>
      </form>
    }
  `,
})
export class ForgotForm {
  private readonly http = inject(HttpClient);
  protected email = '';
  protected readonly loading = signal(false);
  protected readonly sent = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  protected async submit() {
    if (!/^\S+@\S+\.\S+$/.test(this.email.trim())) {
      this.error.set('Escribe un correo válido.');
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    try {
      const res = await firstValueFrom(this.http.post<{ message: string }>(`${environment.apiUrl}/auth/forgot-password`, { email: this.email.trim() }));
      this.sent.set(res.message);
    } catch (e) {
      this.error.set(apiMessage(e, CONNECTION_ERROR));
    } finally {
      this.loading.set(false);
    }
  }
}
