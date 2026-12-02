import { ChangeDetectionStrategy, Component, input, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideEye, LucideEyeOff } from '@lucide/angular';

/** Campo de contraseña con botón para mostrarla. Compartido por los pasos del modal (spec 029). */
@Component({
  selector: 'app-password-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, LucideEye, LucideEyeOff],
  template: `
    <label [for]="inputId()" class="mb-1.5 block text-sm font-medium" style="color: var(--as-text);">{{ label() }}</label>
    <div class="relative">
      <input
        [id]="inputId()" [name]="inputId()" [type]="show() ? 'text' : 'password'" [autocomplete]="autocomplete()"
        [ngModel]="value()" (ngModelChange)="value.set($event)" [ngModelOptions]="{ standalone: true }"
        [attr.aria-invalid]="error() ? 'true' : null" [attr.aria-describedby]="error() ? inputId() + '-error' : null"
        class="sd-input block h-11 w-full px-3.5 pr-11 text-[15px] transition-all"
        style="background: var(--as-surface); border: 1px solid var(--as-border-strong); border-radius: 8px; color: var(--as-text);"
      />
      <button type="button" (click)="show.set(!show())" [attr.aria-label]="show() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
        class="absolute inset-y-0 right-0 grid w-11 place-items-center transition-colors" style="color: var(--as-text-secondary);">
        @if (show()) { <svg lucideEyeOff size="16"></svg> } @else { <svg lucideEye size="16"></svg> }
      </button>
    </div>
    @if (hint() && !error()) { <p class="mt-1.5 text-xs" style="color: var(--as-text-secondary);">{{ hint() }}</p> }
    @if (error()) { <p [id]="inputId() + '-error'" class="mt-1.5 text-xs" style="color: #dc2626;" role="alert">{{ error() }}</p> }
  `,
})
export class PasswordField {
  readonly inputId = input.required<string>();
  readonly label = input('Contraseña');
  readonly autocomplete = input('current-password');
  readonly hint = input<string>();
  readonly error = input<string | null | undefined>(null);
  readonly value = model('');
  protected readonly show = signal(false);
}
