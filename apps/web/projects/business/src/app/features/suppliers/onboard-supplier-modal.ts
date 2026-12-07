import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, model, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Category, RFC_PATTERN, SupplierProfile, SdButton, SdCategoryPicker, SdField, SdInput, SdModal, ToastService, toApiError, SdRfc, SdPersonName, SdPhone, PERSON_NAME_PATTERN, PHONE_PATTERN, MESSAGES, joinPersonName, splitPersonName } from 'ui';
import { SuppliersApi } from './suppliers.api';

/** Spec 010 · CA-1: la empresa da de alta a un proveedor y lo invita por correo. */
@Component({
  selector: 'app-onboard-supplier-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdRfc, SdPersonName, SdPhone, ReactiveFormsModule, SdModal, SdField, SdInput, SdButton, SdCategoryPicker],
  template: `
    <sd-modal size="lg" [title]="editing() ? 'Editar proveedor' : 'Nuevo proveedor'"
      [description]="editing() ? 'Si cambias el correo, le enviamos el acceso a la nueva dirección.' : deliver() ? 'Registra sus datos. Creamos su cuenta y verás una contraseña temporal para entregársela.' : 'Registra sus datos. Si tendrá acceso, creamos su cuenta y le llega un correo para entrar.'" [(open)]="open">
      <form id="onboard-form" [formGroup]="form" (ngSubmit)="save()" class="space-y-6" novalidate>
        @if (!editing()) {
          <fieldset data-testid="access-choice">
            <legend class="sr-only">Cómo trabajará con Sonder</legend>
            <div class="grid gap-3 sm:grid-cols-2">
              <label class="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3.5 hover:bg-slate-50 has-checked:border-primary-600">
                <input type="radio" name="access" class="mt-0.5" [checked]="!noAccess()" (change)="noAccess.set(false)" />
                <span>
                  <span class="block text-sm font-medium text-navy-900">Con acceso a Sonder</span>
                  <span class="block text-xs text-slate-500">Creamos su cuenta y le enviamos un correo para que ponga su contraseña.</span>
                </span>
              </label>
              <label class="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3.5 hover:bg-slate-50 has-checked:border-primary-600">
                <input type="radio" name="access" class="mt-0.5" [checked]="noAccess()" (change)="noAccess.set(true)" />
                <span>
                  <span class="block text-sm font-medium text-navy-900">Sin acceso</span>
                  <span class="block text-xs text-slate-500">Solo lo registras; tú capturas sus cotizaciones.</span>
                </span>
              </label>
            </div>
          </fieldset>
        }

        @if (!editing() && !noAccess()) {
          <label class="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3.5 text-sm hover:bg-slate-50 has-checked:border-primary-600 has-checked:bg-primary-50/60">
            <input type="checkbox" class="mt-0.5" [checked]="deliver()" (change)="deliver.set($any($event.target).checked)" />
            <span><span class="block font-medium text-navy-900">Entregar la contraseña yo mismo</span><span class="block text-xs text-slate-500">No envía correo. Verás una contraseña temporal para dársela por tu medio.</span></span>
          </label>
        }

        <section aria-labelledby="sec-company">
          <h3 id="sec-company" class="mb-3 text-sm font-semibold text-navy-900">Empresa</h3>
          <div class="grid gap-4 sm:grid-cols-2">
            <sd-field label="Nombre comercial" for="s-name" [required]="true" [error]="err('name')">
              <input sdInput id="s-name" formControlName="name" autocomplete="off" maxlength="120" />
            </sd-field>
            <sd-field label="Razón social" for="s-legal" [required]="true" [error]="err('legal_name')">
              <input sdInput id="s-legal" formControlName="legal_name" autocomplete="off" maxlength="200" />
            </sd-field>
            <sd-field label="RFC" for="s-rfc" [required]="true" [error]="err('rfc')" hint="12 o 13 caracteres.">
              <input sdInput sdRfc id="s-rfc" formControlName="rfc" autocomplete="off" class="uppercase" maxlength="13" />
            </sd-field>
            <sd-field label="Ciudad" for="s-city" [optional]="true" [error]="err('city')">
              <input sdInput id="s-city" formControlName="city" autocomplete="off" maxlength="80" />
            </sd-field>
          </div>
        </section>

        <section aria-labelledby="sec-contact" class="border-t border-slate-200 pt-5">
          <h3 id="sec-contact" class="mb-3 text-sm font-semibold text-navy-900">Contacto</h3>
          <div class="grid gap-4 sm:grid-cols-2">
            <sd-field label="Nombre" for="s-contact-first" [required]="!offline()" [optional]="offline()" [error]="err('contact_first_name')">
              <input sdInput sdPersonName id="s-contact-first" formControlName="contact_first_name" autocomplete="off" maxlength="60" />
            </sd-field>
            <sd-field label="Apellido" for="s-contact-last" [required]="!offline()" [optional]="offline()" [error]="err('contact_last_name')">
              <input sdInput sdPersonName id="s-contact-last" formControlName="contact_last_name" autocomplete="off" maxlength="60" />
            </sd-field>
            <sd-field label="Correo" for="s-email" [required]="!offline()" [optional]="offline()" [error]="err('email')">
              <input sdInput id="s-email" type="email" formControlName="email" autocomplete="off" maxlength="160" />
            </sd-field>
            <sd-field label="Teléfono" for="s-phone" [optional]="true" [error]="err('phone')">
              <input sdInput sdPhone id="s-phone" type="tel" formControlName="phone" autocomplete="off" placeholder="10 dígitos" />
            </sd-field>
          </div>
        </section>

        <section role="group" aria-labelledby="sec-categories" class="border-t border-slate-200 pt-5">
          <h3 id="sec-categories" class="mb-1 text-sm font-semibold text-navy-900">Categorías <span class="text-danger-600" aria-hidden="true">*</span></h3>
          <p class="mb-3 text-xs text-slate-500">Elige hasta 6. Así sabrás a quién pedirle cotización.</p>
          <sd-category-picker [allowCustom]="true" [max]="6" [options]="categories()" [value]="selected()" (valueChange)="selected.set($event)" />
          @if (err('categories')) { <p id="s-categories-error" class="mt-1.5 text-sm text-danger-600" role="alert">{{ err('categories') }}</p> }
        </section>
      </form>
      <ng-container modalActions>
        <button sdButton variant="secondary" type="button" (click)="open.set(false)">Cancelar</button>
        <button sdButton type="submit" form="onboard-form" [loading]="saving()">{{ editing() ? 'Guardar cambios' : 'Crear proveedor' }}</button>
      </ng-container>
    </sd-modal>
  `,
})
export class OnboardSupplierModal {
  readonly open = model(false);
  readonly categories = input<Category[]>([]);
  readonly saved = output<SupplierProfile>();
  /** Spec 051 · CA-11: alta sin correo; trae la contraseña temporal para mostrarla una vez. */
  readonly delivered = output<{ supplier: SupplierProfile; password: string }>();

  private readonly api = inject(SuppliersApi);
  private readonly toast = inject(ToastService);
  protected readonly saving = signal(false);
  protected readonly errors = signal<Record<string, string>>({});
  protected readonly selected = signal<string[]>([]);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', Validators.required],
    legal_name: ['', Validators.required],
    rfc: ['', [Validators.required, Validators.pattern(RFC_PATTERN)]],
    contact_first_name: ['', Validators.required],
    contact_last_name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    city: [''],
  });

  protected readonly editing = signal<SupplierProfile | null>(null);
  protected readonly noAccess = signal(false);
  protected readonly deliver = signal(false);
  /** Proveedor sin portal: contacto opcional (spec 043 · CA-3). */
  protected readonly offline = computed(() => this.noAccess() || this.editing()?.has_portal === false);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  reset() {
    this.editing.set(null);
    this.noAccess.set(false);
    this.deliver.set(false);
    this.form.reset();
    this.selected.set([]);
    this.errors.set({});
  }

  /** Spec 016 · CA-1: abre el mismo formulario con los datos cargados. */
  load(s: SupplierProfile) {
    this.reset();
    this.editing.set(s);
    const contact = splitPersonName(s.contact_name ?? '');
    this.form.setValue({
      name: s.name, legal_name: s.legal_name, rfc: s.rfc ?? '', contact_first_name: contact.firstName, contact_last_name: contact.lastName,
      email: s.email ?? '', phone: s.phone ?? '', city: s.city ?? '',
    });
    this.selected.set(s.categories.map((c) => c.value));
  }

  protected err(field: string) { return this.errors()[field] ?? this.errors()[field + '.0'] ?? null; }

  protected async save() {
    const v = this.form.getRawValue();
    const c = this.form.controls;
    const local: Record<string, string> = {};
    if (!v.name.trim()) local['name'] = 'Escribe el nombre comercial.';
    if (!v.legal_name.trim()) local['legal_name'] = 'Escribe la razón social.';
    if (c.rfc.invalid) local['rfc'] = 'El RFC no tiene un formato válido.';
    const offline = this.offline();
    const contactName = joinPersonName(v.contact_first_name, v.contact_last_name);
    if (!offline && !v.contact_first_name.trim()) local['contact_first_name'] = 'Escribe el nombre del contacto.';
    if (!offline && !v.contact_last_name.trim()) local['contact_last_name'] = 'Escribe el apellido del contacto.';
    if ((!offline || v.email) && c.email.invalid) local['email'] = 'Escribe un correo válido.';
    if (contactName && !PERSON_NAME_PATTERN.test(contactName)) local['contact_first_name'] = MESSAGES.personName;
    if (v.phone.trim() && !PHONE_PATTERN.test(v.phone.trim())) local['phone'] = MESSAGES.phone;
    if (this.selected().length === 0) local['categories'] = 'Elige al menos una categoría.';
    this.errors.set(local);
    if (Object.keys(local).length) { this.focusFirstError(); return; }

    this.saving.set(true);
    try {
      const { contact_first_name, contact_last_name, ...rest } = v;
      const body = {
        ...rest, rfc: v.rfc.toUpperCase(), phone: v.phone || null, city: v.city || null, categories: this.selected(),
        email: v.email || null, contact_name: joinPersonName(contact_first_name, contact_last_name) || null, no_access: this.noAccess(), deliver_password: !this.editing() && !this.noAccess() && this.deliver(),
      };
      const current = this.editing();
      const res = await firstValueFrom(current ? this.api.update(current.id, body) : this.api.onboard(body));
      this.open.set(false);
      this.saved.emit(res.data);
      const password = (res as { password?: string | null }).password ?? null;
      if (password) this.delivered.emit({ supplier: res.data, password });
      else this.toast.success(res.message);
    } catch (e) {
      const err = toApiError(e);
      const fields = { ...err.fields };
      if (fields['contact_name'] && !fields['contact_first_name']) fields['contact_first_name'] = fields['contact_name'];
      this.errors.set(fields);
      this.focusFirstError();
      if (!Object.keys(fields).length) this.toast.error(err.message);
    } finally {
      this.saving.set(false);
    }
  }

  /** Spec 043 · CA-6: lleva el foco al primer campo con error, en el orden del formulario. */
  private focusFirstError() {
    const order: [string, string][] = [['name', 's-name'], ['legal_name', 's-legal'], ['rfc', 's-rfc'], ['city', 's-city'],
      ['contact_first_name', 's-contact-first'], ['contact_last_name', 's-contact-last'], ['email', 's-email'], ['phone', 's-phone']];
    const hit = order.find(([f]) => this.err(f));
    queueMicrotask(() => this.host.nativeElement.ownerDocument.getElementById(hit ? hit[1] : '')?.focus());
  }
}
