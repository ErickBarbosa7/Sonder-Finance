import { ChangeDetectionStrategy, Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/** Interruptor accesible (role="switch") para opciones de encendido/apagado. */
@Component({
  selector: 'sd-switch',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SdSwitch), multi: true }],
  template: `
    <button type="button" role="switch" [attr.aria-checked]="checked()" [attr.aria-label]="label()" [disabled]="disabled()" (click)="toggle()"
      class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
      [class]="checked() ? 'bg-primary-600' : 'bg-slate-300'">
      <span class="inline-block size-5 rounded-full bg-white shadow-sm transition-transform" [class]="checked() ? 'translate-x-5.5' : 'translate-x-0.5'"></span>
    </button>
  `,
})
export class SdSwitch implements ControlValueAccessor {
  readonly label = input.required<string>();
  protected readonly checked = signal(false);
  protected readonly disabled = signal(false);
  private onChange: (v: boolean) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(v: boolean | null): void { this.checked.set(!!v); }
  registerOnChange(fn: (v: boolean) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(d: boolean): void { this.disabled.set(d); }

  protected toggle(): void {
    this.checked.update((v) => !v);
    this.onChange(this.checked());
    this.onTouched();
  }
}
