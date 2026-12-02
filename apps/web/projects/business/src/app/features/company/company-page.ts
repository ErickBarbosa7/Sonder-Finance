import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AuthStore, SdCharCount, RFC_PATTERN, SdButton, SdCard, SdCategoryPicker, SdField, SdInput, SdPageHeader, SdSkeleton, ToastService, toApiError, SdRfc, SdPhone, phoneValidator, MESSAGES } from 'ui';
import { SuppliersApi } from '../suppliers/suppliers.api';
import { CompanyApi, visibilityBlockers } from './company.api';

/** Spec 028 · CA-1: datos de la empresa y visibilidad ante proveedores. */
@Component({
  selector: 'app-company-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdCharCount, SdRfc, SdPhone, ReactiveFormsModule, SdPageHeader, SdCard, SdField, SdInput, SdButton, SdSkeleton, SdCategoryPicker],
  template: `
    <sd-page-header title="Mi empresa" description="Tus datos y si los proveedores pueden encontrarte para pedirte conexión." />

    @if (company.isLoading() && !company.hasValue()) {
      <sd-skeleton class="h-96 rounded-xl" />
    } @else {
      <form [formGroup]="form" (ngSubmit)="save()" novalidate class="space-y-6">
        @if (!canEdit()) {
          <p class="rounded-lg bg-slate-100 px-4 py-3 text-sm text-slate-600" role="status">Solo un administrador puede cambiar estos datos.</p>
        }

        <sd-card title="Datos de la empresa">
          <fieldset [disabled]="!canEdit()" class="grid gap-5 sm:grid-cols-2">
            <sd-field label="Nombre comercial" for="name" [required]="true" [error]="err('name')">
              <input sdInput id="name" formControlName="name" maxlength="120" />
            </sd-field>
            <sd-field label="RFC" for="rfc" [error]="err('rfc')">
              <input sdInput sdRfc id="rfc" formControlName="rfc" class="uppercase" maxlength="13" autocomplete="off" />
            </sd-field>
            <sd-field class="sm:col-span-2" label="Razón social" for="legal_name">
              <input sdInput id="legal_name" formControlName="legal_name" maxlength="200" />
            </sd-field>
            <sd-field label="Teléfono" for="phone" [error]="err('phone')"><input sdInput sdPhone id="phone" type="tel" formControlName="phone" placeholder="10 dígitos" /></sd-field>
            <sd-field label="Ciudad" for="city"><input sdInput id="city" formControlName="city" autocomplete="address-level2" maxlength="80" /></sd-field>
            <sd-field class="sm:col-span-2" label="Dirección" for="address"><input sdInput id="address" formControlName="address" maxlength="255" /></sd-field>
          </fieldset>
        </sd-card>

        <sd-card title="Visible para proveedores" subtitle="Apagado por defecto. Si lo enciendes, los proveedores de Sonder te encuentran y pueden pedirte conexión; tú decides si aceptas.">
          <label class="flex items-start gap-3 text-sm">
            <input type="checkbox" class="mt-0.5 size-4" formControlName="directory_visible" [attr.aria-describedby]="'vis-help'" />
            <span>
              <span class="block font-medium text-navy-900">Aparecer en el directorio de empresas</span>
              <span id="vis-help" class="block text-slate-500">Solo verán tu nombre, ciudad, lo que compras y la descripción. Nunca tu RFC, dirección ni cifras.</span>
            </span>
          </label>

          <fieldset [disabled]="!canEdit()" class="mt-5 space-y-5">
            <div>
              <p class="mb-1.5 text-sm font-medium text-slate-800">¿Qué compras?</p>
              <sd-category-picker [allowCustom]="true" [options]="categoryOptions()" [value]="form.controls.directory_categories.value"
                (valueChange)="form.controls.directory_categories.setValue($event); form.controls.directory_categories.markAsDirty()" />
              @if (err('directory_categories')) { <p class="mt-1.5 text-sm text-danger-600" role="alert">{{ err('directory_categories') }}</p> }
            </div>
            <sd-field label="Descripción" for="description" hint="Una o dos frases. Máximo 300 caracteres." [error]="err('directory_description')">
              <textarea sdInput id="description" rows="3" maxlength="300" formControlName="directory_description"></textarea>
              <sd-char-count [value]="form.controls.directory_description.value" [max]="300" />
            </sd-field>
          </fieldset>
        </sd-card>

        @if (canEdit()) {
          <div class="flex justify-end">
            <button sdButton type="submit" [loading]="saving()" [disabled]="form.pristine">Guardar cambios</button>
          </div>
        }
      </form>
    }
  `,
})
export class CompanyPage {
  private readonly api = inject(CompanyApi);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthStore);
  private readonly suppliers = inject(SuppliersApi);
  protected readonly categories = rxResource({ stream: () => this.suppliers.categories() });
  protected readonly categoryOptions = computed(() => (this.categories.hasValue() ? this.categories.value().data : []));
  protected readonly company = rxResource({ stream: () => this.api.get() });
  protected readonly canEdit = computed(() => this.auth.hasAnyRole('admin'));
  protected readonly saving = signal(false);
  protected readonly serverErrors = signal<Record<string, string>>({});

  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required],
    legal_name: [''],
    rfc: ['', Validators.pattern(RFC_PATTERN)],
    phone: ['', phoneValidator],
    city: [''],
    address: [''],
    directory_visible: [false],
    directory_categories: [[] as string[]],
    directory_description: [''],
  });

  constructor() {
    effect(() => {
      const c = this.company.value()?.data;
      if (!c) return;
      this.form.reset({
        name: c.name, legal_name: c.legal_name ?? '', rfc: c.rfc ?? '', phone: c.phone ?? '', city: c.city ?? '', address: c.address ?? '',
        directory_visible: c.directory_visible, directory_categories: c.directory_categories, directory_description: c.directory_description ?? '',
      });
    });
  }

  protected err(field: string): string | null {
    const server = this.serverErrors()[field];
    if (server) return server;
    const v = this.form.getRawValue();
    if (field === 'name' && this.form.controls.name.touched && !v.name.trim()) return 'Escribe el nombre comercial.';
    if (field === 'rfc' && this.form.controls.rfc.invalid) return 'Escribe un RFC válido (12 o 13 caracteres).';
    if (field === 'phone' && this.form.controls.phone.invalid) return MESSAGES.phone;
    return null;
  }

  protected async save() {
    this.serverErrors.set({});
    const v = this.form.getRawValue();
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    if (v.directory_visible) {
      const blockers = visibilityBlockers({ directory_categories: v.directory_categories, directory_description: v.directory_description });
      if (blockers.length) {
        this.serverErrors.set({
          ...(v.directory_categories.length === 0 ? { directory_categories: blockers[0]! } : {}),
          ...(!v.directory_description.trim() ? { directory_description: blockers[blockers.length - 1]! } : {}),
        });
        return;
      }
    }
    this.saving.set(true);
    try {
      await firstValueFrom(this.api.update({
        name: v.name.trim(), legal_name: v.legal_name.trim() || null, rfc: v.rfc.trim().toUpperCase() || null, phone: v.phone.trim() || null,
        city: v.city.trim() || null, address: v.address.trim() || null, directory_visible: v.directory_visible,
        directory_categories: v.directory_categories, directory_description: v.directory_description.trim() || null,
      }));
      this.form.markAsPristine();
      this.toast.success(v.directory_visible ? 'Guardado. Los proveedores ya pueden encontrar tu empresa.' : 'Guardamos los cambios.');
    } catch (e) {
      const err = toApiError(e);
      this.serverErrors.set(err.fields);
      if (!Object.keys(err.fields).length) this.toast.error(err.message);
    } finally {
      this.saving.set(false);
    }
  }
}
