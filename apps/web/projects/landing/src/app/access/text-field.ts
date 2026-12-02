import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SanitizeKind, SdSanitize } from 'ui';

/** Campo de texto con etiqueta, ayuda y error. Compartido por los formularios del modal (spec 029). */
@Component({
  selector: 'app-text-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, SdSanitize],
  template: `
    <label [for]="inputId()" class="mb-1.5 block text-sm font-medium" style="color: var(--as-text);">
      {{ label() }} @if (optional()) { <span class="font-normal" style="color: var(--as-text-secondary);">· opcional</span> }
    </label>
    <input [id]="inputId()" [name]="inputId()" [type]="type()" [autocomplete]="autocomplete()" [placeholder]="placeholder()" [attr.maxlength]="maxlength()" [sdSanitize]="kind()"
      [ngModel]="value()" (ngModelChange)="value.set($event)" [ngModelOptions]="{ standalone: true }"
      [attr.aria-invalid]="error() ? 'true' : null" [attr.aria-describedby]="error() || hint() ? inputId() + '-note' : null"
      class="sd-input block h-11 w-full px-3.5 text-[15px] transition-all" [class.uppercase]="upper()"
      style="background: var(--as-surface); border: 1px solid var(--as-border-strong); border-radius: 8px; color: var(--as-text);" />
    @if (error()) { <p [id]="inputId() + '-note'" class="mt-1.5 text-xs" style="color: #dc2626;" role="alert">{{ error() }}</p> }
    @else if (hint()) { <p [id]="inputId() + '-note'" class="mt-1.5 text-xs" style="color: var(--as-text-secondary);">{{ hint() }}</p> }
  `,
})
export class TextField {
  readonly inputId = input.required<string>();
  readonly label = input.required<string>();
  readonly type = input('text');
  readonly autocomplete = input('off');
  readonly placeholder = input('');
  readonly hint = input<string>();
  readonly error = input<string | null | undefined>(null);
  readonly optional = input(false);
  readonly upper = input(false);
  /** Spec 031: limpia lo que se escribe según el tipo de dato. */
  readonly kind = input<SanitizeKind>('text');
  readonly maxlength = input<number>();
  readonly value = model('');
}
