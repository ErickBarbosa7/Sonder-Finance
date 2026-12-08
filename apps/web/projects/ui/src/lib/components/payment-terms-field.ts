import { ChangeDetectionStrategy, Component, computed, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { SdSelect, SelectOption } from './select';

/** Spec 070: condiciones de pago más comunes. El texto se guarda tal cual en la cotización. */
export const PAYMENT_TERMS = [
  'Contado',
  'Contado contra entrega',
  'Anticipo 50% y resto contra entrega',
  'Crédito 15 días',
  'Crédito 30 días',
  'Crédito 60 días',
] as const;

/** Valor interno de la opción "Otro"; nunca se guarda. */
const OTHER = '__other__';
export const PAYMENT_TERMS_OTHER_LABEL = 'Otro (escribir)';
export const PAYMENT_TERMS_MAX = 120;

/**
 * Spec 070 · Condiciones de pago: lista de opciones y "Otro" para escribir unas distintas.
 * Funciona con ngModel; el valor es el texto final (opción elegida o lo escrito).
 */
@Component({
  selector: 'sd-payment-terms',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdSelect, FormsModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SdPaymentTerms), multi: true }],
  host: { class: 'block space-y-2' },
  template: `
    <sd-select [inputId]="inputId()" [options]="options" [invalid]="invalid()"
      [ngModel]="choice()" (ngModelChange)="pick($event)" [ngModelOptions]="{ standalone: true }" [disabled]="disabled()" />
    @if (choice() === other) {
      <input [id]="inputId() + '-other'" type="text" [disabled]="disabled()" [attr.maxlength]="max" [value]="custom()" (input)="type($any($event.target).value)"
        [attr.aria-invalid]="invalid() || null" aria-label="Escribe las condiciones de pago" placeholder="Ej. Crédito 45 días"
        class="block min-h-[2.625rem] w-full rounded-[var(--radius-control)] bg-white px-3 py-2 text-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-600"
        [class.ring-danger-600]="invalid()" />
    }
  `,
})
export class SdPaymentTerms implements ControlValueAccessor {
  readonly inputId = input.required<string>();
  readonly invalid = input(false);
  protected readonly other = OTHER;
  protected readonly max = PAYMENT_TERMS_MAX;
  protected readonly options: SelectOption<string>[] = [
    ...PAYMENT_TERMS.map((t) => ({ value: t as string, label: t })),
    { value: OTHER, label: PAYMENT_TERMS_OTHER_LABEL },
  ];
  protected readonly choice = signal<string>(PAYMENT_TERMS[0]);
  protected readonly custom = signal('');
  protected readonly disabled = signal(false);
  protected readonly value = computed(() => (this.choice() === OTHER ? this.custom() : this.choice()));
  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(v: string | null): void {
    const text = (v ?? '').trim();
    if (!text || (PAYMENT_TERMS as readonly string[]).includes(text)) {
      this.choice.set(text || PAYMENT_TERMS[0]);
      this.custom.set('');
    } else {
      this.choice.set(OTHER);
      this.custom.set(text);
    }
  }
  registerOnChange(fn: (v: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(d: boolean): void { this.disabled.set(d); }

  protected pick(v: string) {
    this.choice.set(v);
    this.onChange(this.value());
    this.onTouched();
  }

  protected type(v: string) {
    this.custom.set(v);
    this.onChange(v);
  }
}
