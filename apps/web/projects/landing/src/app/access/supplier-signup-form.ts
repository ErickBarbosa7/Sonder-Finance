import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { AccessView, handoffUrl } from './access-state';
import { AccountFields } from './signup-parts';
import { addCustomCategory, joinPersonName } from 'ui';
import { Errors, MAX_CATEGORIES, accountErrors, categoryErrors, stepOfError, supplierBusinessErrors } from './signup-rules';
import { StepBar } from './step-bar';
import { TextField } from './text-field';

const STEPS = ['Tu cuenta', 'Tu negocio', 'Qué vendes'];
interface Category { value: string; label: string }

/** Crear cuenta de proveedor en tres pasos cortos (specs 004 y 029 · CA-4). Al terminar entra a Suppliers. */
@Component({
  selector: 'app-supplier-signup-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StepBar, TextField, AccountFields],
  template: `
    <app-step-bar [steps]="steps" [current]="step()" />
    @if (error()) {
      <p class="mb-4 rounded-xl px-4 py-3 text-sm" style="border: 1px solid rgba(180,50,50,.22); background: rgba(180,50,50,.06); color: var(--as-text);" role="alert">{{ error() }}</p>
    }
    <form (submit)="next($event)" novalidate>
      @switch (step()) {
        @case (0) {
          <app-account-fields [(firstName)]="firstName" [(lastName)]="lastName" [(email)]="email" [(password)]="password" [(confirm)]="confirm"
            [errors]="{ first_name: errors()['user.first_name'], last_name: errors()['user.last_name'], email: errors()['user.email'], password: errors()['user.password'] }" />
          @if (errors()['user.email']?.includes('Inicia sesión')) {
            <p class="mt-2 text-xs"><button type="button" class="font-medium underline sd-link" style="color: var(--as-accent);" (click)="go.emit('entrar')">Entrar a tu cuenta</button></p>
          }
        }
        @case (1) {
          <div class="space-y-5">
            <app-text-field inputId="sup-name" label="Nombre con el que te conocen tus clientes" autocomplete="organization" [maxlength]="120" placeholder="Ej. Blancos del Centro" [(value)]="bizName" [error]="errors()['supplier.name'] ?? null" />
            <app-text-field inputId="sup-legal" label="Razón social" [maxlength]="200" placeholder="Ej. Blancos del Centro S.A. de C.V." [(value)]="legalName" [error]="errors()['supplier.legal_name'] ?? null" />
            <app-text-field inputId="sup-rfc" label="RFC" [upper]="true" kind="rfc" [maxlength]="13" placeholder="12 o 13 caracteres" [(value)]="rfc" [error]="errors()['supplier.rfc'] ?? null" />
            <app-text-field inputId="sup-email" label="Correo de ventas" type="email" [maxlength]="160" autocomplete="email" hint="Aquí te llegan los avisos de cotizaciones." [(value)]="salesEmail" [error]="errors()['supplier.email'] ?? null" />
            <app-text-field inputId="sup-phone" label="Teléfono" type="tel" autocomplete="tel" kind="phone" [maxlength]="10" placeholder="10 dígitos" [(value)]="phone" [error]="errors()['supplier.phone'] ?? null" />
            <app-text-field inputId="sup-city" label="Ciudad" [maxlength]="80" [optional]="true" autocomplete="address-level2" [(value)]="city" />
          </div>
        }
        @default {
          <fieldset>
            <legend class="mb-1 text-sm font-medium" style="color: var(--as-text);">¿Qué vendes?</legend>
            <p class="mb-3 text-xs" style="color: var(--as-text-secondary);">Elige hasta {{ max }}. Si la tuya no está, escríbela abajo.</p>
            <div class="flex flex-wrap gap-2">
              @for (c of categories.value() ?? []; track c.value) {
                <button type="button" (click)="toggle(c.value)" [attr.aria-pressed]="selected().includes(c.value)"
                  class="rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors"
                  [style.background]="selected().includes(c.value) ? 'var(--as-accent)' : 'transparent'"
                  [style.color]="selected().includes(c.value) ? 'var(--as-accent-text)' : 'var(--as-text)'"
                  [style.border]="selected().includes(c.value) ? '1px solid var(--as-accent)' : '1px solid var(--as-border-strong)'">{{ c.label }}</button>
              }
            </div>
            @if (selectedOwn().length) {
              <div class="mt-2 flex flex-wrap gap-2">
                @for (c of selectedOwn(); track c) {
                  <button type="button" (click)="toggle(c)" [attr.aria-label]="'Quitar ' + c" class="rounded-full px-3.5 py-1.5 text-sm font-medium"
                    style="background: var(--as-accent); color: var(--as-accent-text); border: 1px solid var(--as-accent);">{{ c }} ✕</button>
                }
              </div>
            }
            <div class="mt-3">
              <label for="sup-other" class="mb-1.5 block text-sm font-medium" style="color: var(--as-text);">¿No está la tuya? Escríbela</label>
              <div class="flex gap-2">
                <input id="sup-other" type="text" maxlength="40" [value]="draft()" (input)="draft.set($any($event.target).value); otherError.set(null)"
                  (keydown.enter)="$event.preventDefault(); addOther()" placeholder="Ej. Uniformes" class="sd-input block h-11 w-full px-3.5 text-[15px]"
                  style="background: var(--as-surface); border: 1px solid var(--as-border-strong); border-radius: 8px; color: var(--as-text);"
                  [attr.aria-invalid]="otherError() ? 'true' : null" />
                <button type="button" (click)="addOther()" class="sd-btn-ghost h-11 shrink-0 px-4 text-sm font-semibold"
                  style="border: 1px solid var(--as-border-strong); border-radius: 999px; color: var(--as-text); background: transparent;">Agregar</button>
              </div>
              @if (otherError()) { <p class="mt-1.5 text-xs" style="color: #dc2626;" role="alert">{{ otherError() }}</p> }
            </div>
            @if (errors()['supplier.categories']) { <p class="mt-2 text-xs" style="color: #dc2626;" role="alert">{{ errors()['supplier.categories'] }}</p> }
          </fieldset>
        }
      }
      <div class="mt-8 flex gap-3">
        @if (step() > 0) {
          <button type="button" (click)="step.set(step() - 1)" class="sd-btn-ghost inline-flex h-11 items-center px-5 text-sm font-semibold transition-all"
            style="border: 1px solid var(--as-border-strong); border-radius: 999px; color: var(--as-text); background: transparent;">Atrás</button>
        }
        <button type="submit" [disabled]="loading()" class="sd-btn-primary inline-flex h-11 flex-1 items-center justify-center text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-60"
          style="background: var(--as-accent); color: var(--as-accent-text); border-radius: 999px;">
          {{ step() < 2 ? 'Continuar' : loading() ? 'Creando tu cuenta…' : 'Crear mi cuenta de proveedor' }}
        </button>
      </div>
    </form>
  `,
})
export class SupplierSignupForm {
  readonly go = output<AccessView>();
  private readonly http = inject(HttpClient);
  protected readonly steps = STEPS;
  protected readonly max = MAX_CATEGORIES;
  protected readonly step = signal(0);
  protected readonly firstName = signal('');
  protected readonly lastName = signal('');
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly confirm = signal('');
  protected readonly bizName = signal('');
  protected readonly legalName = signal('');
  protected readonly rfc = signal('');
  protected readonly salesEmail = signal('');
  protected readonly phone = signal('');
  protected readonly city = signal('');
  protected readonly selected = signal<string[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly errors = signal<Errors>({});
  protected readonly categories = rxResource({
    stream: () => this.http.get<{ data: Category[] }>(`${environment.apiUrl}/supplier-categories`).pipe(map((r) => r.data)),
  });

  protected readonly draft = signal('');
  protected readonly otherError = signal<string | null>(null);
  protected selectedOwn = () => this.selected().filter((v) => !(this.categories.hasValue() ? this.categories.value() : []).some((c) => c.value === v));

  protected addOther() {
    const res = addCustomCategory(this.selected(), this.draft(), this.categories.hasValue() ? this.categories.value() : [], MAX_CATEGORIES);
    if (res.error) { this.otherError.set(res.error); return; }
    this.selected.set(res.value);
    this.draft.set('');
  }

  protected toggle(value: string) {
    this.selected.update((s) => (s.includes(value) ? s.filter((v) => v !== value) : [...s, value]));
  }

  private validate(step: number): Errors {
    if (step === 0) return accountErrors({ firstName: this.firstName(), lastName: this.lastName(), email: this.email(), password: this.password(), confirm: this.confirm() }, 'user');
    if (step === 1) return supplierBusinessErrors({ name: this.bizName(), legal_name: this.legalName(), rfc: this.rfc(), email: this.salesEmail(), phone: this.phone() });
    return categoryErrors(this.selected());
  }

  protected next(e: Event) {
    e.preventDefault();
    this.error.set(null);
    const found = this.validate(this.step());
    this.errors.set(found);
    if (Object.keys(found).length) return;
    if (this.step() < 2) { this.step.update((s) => s + 1); return; }
    void this.submit();
  }

  private async submit() {
    this.loading.set(true);
    try {
      const res = await firstValueFrom(this.http.post<{ token: string }>(`${environment.apiUrl}/supplier/register`, {
        user: { name: joinPersonName(this.firstName(), this.lastName()), email: this.email().trim(), password: this.password(), password_confirmation: this.confirm() },
        supplier: {
          name: this.bizName().trim(), legal_name: this.legalName().trim(), rfc: this.rfc().trim().toUpperCase(), email: this.salesEmail().trim(),
          phone: this.phone().trim(), city: this.city().trim() || null, categories: this.selected(),
        },
      }));
      window.location.replace(handoffUrl(environment.suppliersUrl, res.token, '/inicio'));
    } catch (e) {
      if (e instanceof HttpErrorResponse && e.status === 422) {
        const server = Object.fromEntries(Object.entries((e.error?.errors ?? {}) as Record<string, string[]>).map(([k, v]) => [k, v[0] ?? '']));
        if (server['user.name'] && !server['user.first_name']) server['user.first_name'] = server['user.name'];
        this.errors.set(server);
        this.step.set(stepOfError(Object.keys(server), { user: 0, 'supplier.categories': 2, supplier: 1 }));
      } else if (e instanceof HttpErrorResponse && e.status === 429) {
        this.error.set('Demasiados intentos. Espera un minuto e inténtalo de nuevo.');
      } else {
        this.error.set('No pudimos crear tu cuenta. Revisa tu conexión e inténtalo de nuevo.');
      }
      this.loading.set(false);
    }
  }
}
