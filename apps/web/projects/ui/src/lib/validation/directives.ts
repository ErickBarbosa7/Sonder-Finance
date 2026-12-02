import { Directive, ElementRef, HostListener, inject, input } from '@angular/core';
import { cleanMoney, cleanPersonName, cleanRfc, onlyDigits, PHONE_LENGTH } from './rules';

/**
 * Limpia lo que se escribe o se pega. Si cambia el valor, vuelve a emitir `input`
 * para que ngModel y los formularios reactivos reciban el valor limpio.
 */
@Directive()
abstract class SanitizeBase {
  protected readonly el = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  protected abstract clean(value: string): string;

  @HostListener('input')
  onInput(): void {
    const cleaned = this.clean(this.el.value);
    if (cleaned !== this.el.value) {
      this.el.value = cleaned;
      this.el.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }
}

/** Teléfono: solo dígitos, máximo 10 (spec 031 · CA-1). */
@Directive({
  selector: 'input[sdPhone]',
  host: { inputmode: 'numeric', autocomplete: 'tel-national', '[attr.maxlength]': '10', '[attr.pattern]': '"[0-9]{10}"' },
})
export class SdPhone extends SanitizeBase {
  protected clean = (v: string) => onlyDigits(v, PHONE_LENGTH);
}

/** Nombre de persona: sin dígitos ni símbolos (CA-3). */
@Directive({ selector: 'input[sdPersonName]', host: { autocomplete: 'name' } })
export class SdPersonName extends SanitizeBase {
  protected clean = (v: string) => cleanPersonName(v);
}

/** RFC: mayúsculas, solo letras, dígitos y & (CA-4). */
@Directive({ selector: 'input[sdRfc]', host: { '[attr.maxlength]': '13', autocomplete: 'off', spellcheck: 'false' } })
export class SdRfc extends SanitizeBase {
  protected clean = (v: string) => cleanRfc(v);
}

/** Monto: solo números y máximo `sdMoney` decimales (por defecto 2) (CA-5). */
@Directive({ selector: 'input[sdMoney]', host: { inputmode: 'decimal' } })
export class SdMoney extends SanitizeBase {
  readonly decimals = input(2, { alias: 'sdMoney', transform: (v: number | '') => (v === '' ? 2 : v) });
  protected clean = (v: string) => cleanMoney(v, this.decimals());
}

/** Cantidad entera o con decimales opcionales: solo números. */
@Directive({ selector: 'input[sdDigits]', host: { inputmode: 'numeric' } })
export class SdDigits extends SanitizeBase {
  protected clean = (v: string) => onlyDigits(v);
}

export type SanitizeKind = 'text' | 'phone' | 'personName' | 'rfc' | 'money';

/** Una sola directiva con `kind`, para componentes que eligen la regla en tiempo de ejecución. */
@Directive({
  selector: 'input[sdSanitize]',
  host: { '[attr.inputmode]': 'inputMode()' },
})
export class SdSanitize extends SanitizeBase {
  readonly kind = input<SanitizeKind>('text', { alias: 'sdSanitize' });
  protected inputMode() {
    return { phone: 'numeric', money: 'decimal' }[this.kind() as 'phone' | 'money'] ?? null;
  }
  protected clean(v: string): string {
    switch (this.kind()) {
      case 'phone': return onlyDigits(v, PHONE_LENGTH);
      case 'personName': return cleanPersonName(v);
      case 'rfc': return cleanRfc(v);
      case 'money': return cleanMoney(v);
      default: return v;
    }
  }
}
