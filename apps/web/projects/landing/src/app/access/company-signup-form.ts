import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { joinPersonName } from 'ui';
import { environment } from '../../environments/environment';
import { AccessView, handoffUrl } from './access-state';
import { AccountFields } from './signup-parts';
import { Errors, accountErrors, companyErrors, stepOfError } from './signup-rules';
import { StepBar } from './step-bar';
import { TextField } from './text-field';

const STEPS = ['Tu empresa', 'Tu cuenta'];

/** Crear cuenta de empresa en dos pasos (specs 019 y 029 · CA-3). Al terminar entra a Business. */
@Component({
  selector: 'app-company-signup-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StepBar, TextField, AccountFields],
  template: `
    <app-step-bar [steps]="steps" [current]="step()" />
    @if (error()) {
      <p class="mb-4 rounded-xl px-4 py-3 text-sm" style="border: 1px solid rgba(180,50,50,.22); background: rgba(180,50,50,.06); color: var(--as-text);" role="alert">{{ error() }}</p>
    }
    <form (submit)="next($event)" novalidate>
      @if (step() === 0) {
        <div class="space-y-5">
          <app-text-field inputId="signup-company" label="Nombre de la empresa" [maxlength]="160" autocomplete="organization" placeholder="Ej. Cafetería La Esquina" [(value)]="company" [error]="errors()['company.name'] ?? null" />
          <app-text-field inputId="signup-rfc" label="RFC" [optional]="true" [upper]="true" kind="rfc" [maxlength]="13" placeholder="12 o 13 caracteres" hint="Lo puedes agregar después." [(value)]="rfc" [error]="errors()['company.rfc'] ?? null" />
        </div>
      } @else {
        <app-account-fields [(firstName)]="firstName" [(lastName)]="lastName" [(email)]="email" [(password)]="password" [(confirm)]="confirm"
          [errors]="{ first_name: errors()['user.first_name'], last_name: errors()['user.last_name'], email: errors()['user.email'], password: errors()['user.password'] }" />
        @if (emailTaken()) {
          <p class="mt-2 text-xs"><button type="button" class="font-medium underline sd-link" style="color: var(--as-accent);" (click)="go.emit('entrar')">Entrar a tu cuenta</button></p>
        }
      }
      <div class="mt-8 flex gap-3">
        @if (step() === 1) {
          <button type="button" (click)="step.set(0)" class="sd-btn-ghost inline-flex h-11 items-center px-5 text-sm font-semibold transition-all"
            style="border: 1px solid var(--as-border-strong); border-radius: 999px; color: var(--as-text); background: transparent;">Atrás</button>
        }
        <button type="submit" [disabled]="loading()" class="sd-btn-primary inline-flex h-11 flex-1 items-center justify-center text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-60"
          style="background: var(--as-accent); color: var(--as-accent-text); border-radius: 999px;">
          {{ step() === 0 ? 'Continuar' : loading() ? 'Creando tu cuenta…' : 'Crear la cuenta de mi empresa' }}
        </button>
      </div>
    </form>
  `,
})
export class CompanySignupForm {
  readonly go = output<AccessView>();
  private readonly http = inject(HttpClient);
  protected readonly steps = STEPS;
  protected readonly step = signal(0);
  protected readonly company = signal('');
  protected readonly rfc = signal('');
  protected readonly firstName = signal('');
  protected readonly lastName = signal('');
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly confirm = signal('');
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly errors = signal<Errors>({});
  protected emailTaken = () => !!this.errors()['user.email']?.includes('Inicia sesión');

  protected next(e: Event) {
    e.preventDefault();
    this.error.set(null);
    const first = companyErrors({ name: this.company(), rfc: this.rfc() });
    if (this.step() === 0) {
      this.errors.set(first);
      if (!Object.keys(first).length) this.step.set(1);
      return;
    }
    const all = { ...first, ...accountErrors({ firstName: this.firstName(), lastName: this.lastName(), email: this.email(), password: this.password(), confirm: this.confirm() }, 'user') };
    this.errors.set(all);
    if (Object.keys(all).length) { if (Object.keys(first).length) this.step.set(0); return; }
    void this.submit();
  }

  private async submit() {
    this.loading.set(true);
    try {
      const res = await firstValueFrom(this.http.post<{ token: string }>(`${environment.apiUrl}/company/register`, {
        company: { name: this.company().trim(), rfc: this.rfc().trim().toUpperCase() || null },
        user: { name: joinPersonName(this.firstName(), this.lastName()), email: this.email().trim(), password: this.password(), password_confirmation: this.confirm() },
      }));
      window.location.replace(handoffUrl(environment.businessUrl, res.token, '/inicio'));
    } catch (e) {
      if (e instanceof HttpErrorResponse && e.status === 422) {
        const server = Object.fromEntries(Object.entries((e.error?.errors ?? {}) as Record<string, string[]>).map(([k, v]) => [k, v[0] ?? '']));
        if (server['user.name'] && !server['user.first_name']) server['user.first_name'] = server['user.name'];
        this.errors.set(server);
        this.step.set(stepOfError(Object.keys(server), { company: 0, user: 1 }));
      } else if (e instanceof HttpErrorResponse && e.status === 429) {
        this.error.set('Demasiados intentos. Espera un minuto e inténtalo de nuevo.');
      } else {
        this.error.set('No pudimos crear tu cuenta. Revisa tu conexión e inténtalo de nuevo.');
      }
      this.loading.set(false);
    }
  }
}
