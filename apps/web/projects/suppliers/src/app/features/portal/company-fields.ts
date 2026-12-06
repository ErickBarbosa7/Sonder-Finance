import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RFC_PATTERN, SdCategoryPicker, SdField, SdInput, SdRfc, SdPhone, SdCharCount, phoneValidator, MESSAGES as MSG } from 'ui';
import { PortalApi } from './portal.api';

export function buildCompanyForm(fb: FormBuilder) {
  return fb.nonNullable.group({
    name: ['', Validators.required],
    legal_name: ['', Validators.required],
    rfc: ['', [Validators.required, Validators.pattern(RFC_PATTERN)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, phoneValidator]],
    city: [''],
    address: [''],
    categories: [[] as string[], Validators.required],
    description: [''],
  });
}
export type CompanyForm = ReturnType<typeof buildCompanyForm>;

const MESSAGES: Record<string, string> = {
  name: 'Escribe el nombre comercial.',
  legal_name: 'Escribe la razón social.',
  rfc: 'Escribe un RFC válido (12 o 13 caracteres).',
  email: 'Escribe un correo válido.',
  phone: MSG.phone,
  categories: 'Elige al menos una categoría.',
};

/** Campos de datos de empresa del proveedor (registro y perfil). */
@Component({
  selector: 'app-company-fields',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdRfc, SdPhone, SdCharCount, ReactiveFormsModule, SdField, SdInput, SdCategoryPicker],
  template: `
    <div [formGroup]="form()" class="grid gap-5 sm:grid-cols-2">
      @if (section() !== 'directory') {
      <sd-field label="Nombre comercial" for="name" [required]="true" [error]="err('name')">
        <input sdInput id="name" formControlName="name" maxlength="120" placeholder="Aceros del Centro" />
      </sd-field>
      <sd-field label="RFC" for="rfc" [required]="true" [error]="err('rfc')">
        <input sdInput sdRfc id="rfc" formControlName="rfc" class="uppercase" maxlength="13" autocomplete="off" />
      </sd-field>
      <sd-field class="sm:col-span-2" label="Razón social" for="legal_name" [required]="true" [error]="err('legal_name')">
        <input sdInput id="legal_name" formControlName="legal_name" maxlength="200" placeholder="Aceros del Centro S.A. de C.V." />
      </sd-field>
      <sd-field label="Correo de ventas" for="semail" [required]="true" [error]="err('email')">
        <input sdInput id="semail" type="email" formControlName="email" maxlength="160" />
      </sd-field>
      <sd-field label="Teléfono" for="phone" [required]="true" [error]="err('phone')">
        <input sdInput sdPhone id="phone" type="tel" formControlName="phone" autocomplete="tel" placeholder="10 dígitos" />
      </sd-field>
      <sd-field label="Ciudad" for="city">
        <input sdInput id="city" formControlName="city" autocomplete="address-level2" maxlength="80" />
      </sd-field>
      <sd-field label="Dirección" for="address">
        <input sdInput id="address" formControlName="address" autocomplete="street-address" maxlength="255" />
      </sd-field>
      }
      @if (section() !== 'data') {
      <fieldset class="sm:col-span-2">
        <legend class="mb-1.5 text-sm font-medium text-slate-800">¿Qué vendes? <span class="text-danger-600" aria-hidden="true">*</span></legend>
        <p class="mb-3 text-sm text-slate-500">Las empresas te encuentran en el directorio por estas categorías.</p>
        <sd-category-picker [allowCustom]="true" [max]="6" [options]="categories.value()?.data ?? []" [value]="form().controls.categories.value"
          (valueChange)="form().controls.categories.setValue($event); form().controls.categories.markAsTouched()" />
        @if (err('categories')) { <p class="mt-1.5 text-sm text-danger-600" role="alert">{{ err('categories') }}</p> }
      </fieldset>
      <sd-field class="sm:col-span-2" label="Descripción" for="description" hint="Opcional. Cuéntales a las empresas qué te distingue.">
        <textarea sdInput id="description" rows="3" maxlength="1000" formControlName="description"></textarea>
        <sd-char-count [value]="form().controls.description.value" [max]="1000" />
      </sd-field>
      }
    </div>
  `,
})
export class CompanyFields {
  /** `all` en el registro; `data` y `directory` en el perfil, que edita cada tarjeta por separado. */
  readonly section = input<'all' | 'data' | 'directory'>('all');
  readonly form = input.required<CompanyForm | FormGroup>();
  readonly submitted = input(false);
  readonly serverErrors = input<Record<string, string>>({});
  private readonly api = inject(PortalApi);
  protected readonly categories = rxResource({ stream: () => this.api.categories() });

  protected err(key: string): string | null {
    const server = this.serverErrors()[key] ?? this.serverErrors()['supplier.' + key];
    if (server) return server;
    const c = (this.form() as CompanyForm).get(key);
    if (!c || c.valid || !(c.touched || this.submitted())) return null;
    return MESSAGES[key] ?? 'Revisa este campo.';
  }
}
