import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { passwordStrength } from './signup-rules';
import { PasswordField } from './password-field';
import { TextField } from './text-field';

const BARS = ['bg-danger-600', 'bg-danger-600', 'bg-warning-500', 'bg-primary-600', 'bg-success-600'];

/** Nombre, apellido, correo y contraseña con medidor de fuerza. Mismo paso para empresa y proveedor (spec 029). */
@Component({
  selector: 'app-account-fields',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TextField, PasswordField],
  template: `
    <div class="space-y-5">
      <div class="grid gap-4 sm:grid-cols-2">
        <app-text-field inputId="signup-first-name" label="Nombre" autocomplete="given-name" kind="personName" [maxlength]="60" placeholder="Ej. Ana" [(value)]="firstName" [error]="errors()['first_name']" />
        <app-text-field inputId="signup-last-name" label="Apellido" autocomplete="family-name" kind="personName" [maxlength]="60" placeholder="Ej. Torres" [(value)]="lastName" [error]="errors()['last_name']" />
      </div>
      <app-text-field inputId="signup-email" label="Correo de trabajo" type="email" [maxlength]="160" autocomplete="email" placeholder="nombre@empresa.com" [(value)]="email" [error]="errors()['email']" />
      <div>
        <app-password-field inputId="signup-password" label="Contraseña" autocomplete="new-password" [(value)]="password" [error]="errors()['password']" />
        <div class="mt-2 grid grid-cols-4 gap-1.5" aria-hidden="true">
          @for (i of [1, 2, 3, 4]; track i) {
            <span class="h-1 rounded-full transition-colors" [class]="strength().score >= i ? bar() : ''" [style.background]="strength().score < i ? 'var(--as-surface-elevated)' : null"></span>
          }
        </div>
        @if (!errors()['password']) { <p class="mt-1.5 text-xs" style="color: var(--as-text-secondary);">{{ strength().label }}</p> }
      </div>
      <app-password-field inputId="signup-confirm" label="Repite la contraseña" autocomplete="new-password" [(value)]="confirm" [error]="mismatch()" />
    </div>
  `,
})
export class AccountFields {
  readonly firstName = model('');
  readonly lastName = model('');
  readonly email = model('');
  readonly password = model('');
  readonly confirm = model('');
  /** Errores con la clave sin prefijo: `first_name`, `last_name`, `email`, `password`. */
  readonly errors = input<Record<string, string | undefined>>({});
  protected readonly strength = computed(() => passwordStrength(this.password()));
  protected readonly bar = computed(() => BARS[this.strength().score]);
  protected readonly mismatch = computed(() => (this.confirm() && this.password() !== this.confirm() ? 'Las contraseñas no coinciden.' : null));
}
