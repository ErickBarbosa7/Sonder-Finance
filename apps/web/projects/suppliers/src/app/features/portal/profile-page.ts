import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { SdButton, SdCard, SdPageHeader, SdSkeleton, ToastService, toApiError, SdHelp } from 'ui';
import { CompanyFields, buildCompanyForm } from './company-fields';
import { PortalApi } from './portal.api';

@Component({
  selector: 'app-profile-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdHelp, ReactiveFormsModule, SdPageHeader, SdCard, SdButton, SdSkeleton, CompanyFields],
  template: `
    <sd-page-header title="Perfil de empresa" description="Esta información aparece en el directorio de Sonder. El contacto completo solo lo ven tus clientes."><sd-help topic="profile" /></sd-page-header>
    @if (profile.isLoading() && !profile.hasValue()) {
      <sd-skeleton class="h-96 rounded-xl" />
    } @else {
      <form [formGroup]="form" (ngSubmit)="save()" novalidate class="space-y-6">
        <div class="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <sd-card title="Datos de la empresa" subtitle="Así te ven tus clientes en cotizaciones y órdenes.">
          @if (editing() !== 'data') {
            <button cardActions sdButton variant="secondary" type="button" [disabled]="editing() !== null" (click)="editing.set('data')">Editar</button>
          }
          @if (editing() !== 'data') {
            <div class="mb-5 flex items-center gap-4 border-b border-slate-100 pb-5">
              <span class="grid size-14 shrink-0 place-items-center rounded-xl bg-navy-900 text-xl font-semibold text-white" aria-hidden="true">{{ initial() }}</span>
              <div class="min-w-0">
                <p class="truncate text-lg font-semibold text-navy-900">{{ show(saved()?.name) }}</p>
                <p class="truncate text-sm text-slate-500">{{ show(saved()?.legal_name) }}</p>
              </div>
            </div>
            <dl class="grid gap-x-8 gap-y-5 text-sm sm:grid-cols-2" aria-label="Datos de la empresa">
              <div><dt class="text-xs font-medium uppercase tracking-wide text-slate-500">Nombre comercial</dt><dd class="mt-1 font-medium text-navy-900">{{ show(saved()?.name) }}</dd></div>
              <div><dt class="text-xs font-medium uppercase tracking-wide text-slate-500">RFC</dt><dd class="mt-1 font-medium text-navy-900">{{ show(saved()?.rfc) }}</dd></div>
              <div class="sm:col-span-2"><dt class="text-xs font-medium uppercase tracking-wide text-slate-500">Razón social</dt><dd class="mt-1 font-medium text-navy-900">{{ show(saved()?.legal_name) }}</dd></div>
              <div><dt class="text-xs font-medium uppercase tracking-wide text-slate-500">Correo de ventas</dt><dd class="mt-1 font-medium text-navy-900">{{ show(saved()?.email) }}</dd></div>
              <div><dt class="text-xs font-medium uppercase tracking-wide text-slate-500">Teléfono</dt><dd class="mt-1 font-medium text-navy-900">{{ show(saved()?.phone) }}</dd></div>
              <div><dt class="text-xs font-medium uppercase tracking-wide text-slate-500">Ciudad</dt><dd class="mt-1 font-medium text-navy-900">{{ show(saved()?.city) }}</dd></div>
              <div><dt class="text-xs font-medium uppercase tracking-wide text-slate-500">Dirección</dt><dd class="mt-1 font-medium text-navy-900">{{ show(saved()?.address) }}</dd></div>
            </dl>
          } @else {
            <app-company-fields section="data" [form]="form" [submitted]="submitted()" [serverErrors]="serverErrors()" />
            <div class="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-5">
              <button sdButton variant="secondary" type="button" (click)="cancel()">Cancelar</button>
              <button sdButton type="submit" [loading]="saving()">Guardar cambios</button>
            </div>
          }
        </sd-card>

        <sd-card title="Visible para empresas" subtitle="Así te encuentran las empresas en el directorio de Sonder. El contacto completo solo lo ven tus clientes.">
          @if (editing() !== 'directory') {
            <button cardActions sdButton variant="secondary" type="button" [disabled]="editing() !== null" (click)="editing.set('directory')">Editar</button>
          }
          @if (editing() !== 'directory') {
            <dl class="space-y-5 text-sm" aria-label="Visibilidad en el directorio">
              <div><dt class="text-xs font-medium uppercase tracking-wide text-slate-500">¿Qué vendes?</dt><dd class="mt-1 font-medium text-navy-900">{{ categoryLabels() }}</dd></div>
              <div><dt class="text-xs font-medium uppercase tracking-wide text-slate-500">Descripción</dt><dd class="mt-1 font-medium text-navy-900">{{ show(saved()?.description) }}</dd></div>
            </dl>
          } @else {
            <app-company-fields section="directory" [form]="form" [submitted]="submitted()" [serverErrors]="serverErrors()" />
            <div class="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-5">
              <button sdButton variant="secondary" type="button" (click)="cancel()">Cancelar</button>
              <button sdButton type="submit" [loading]="saving()">Guardar cambios</button>
            </div>
          }
        </sd-card>
        </div>
      </form>
    }
  `,
})
export class ProfilePage {
  private readonly api = inject(PortalApi);
  private readonly toast = inject(ToastService);
  protected readonly form = buildCompanyForm(inject(FormBuilder));
  protected readonly profile = rxResource({ stream: () => this.api.profile() });
  protected readonly saving = signal(false);
  protected readonly editing = signal<'data' | 'directory' | null>(null);
  protected readonly saved = computed(() => this.profile.value()?.data ?? null);
  protected readonly initial = computed(() => (this.saved()?.name?.trim().charAt(0) || '?').toUpperCase());
  protected readonly categoryLabels = computed(() => this.saved()?.categories.map((c) => c.label).join(', ') || 'Sin registrar');
  protected readonly submitted = signal(false);
  protected readonly serverErrors = signal<Record<string, string>>({});

  constructor() {
    effect(() => {
      if (this.profile.value()?.data) this.resetForm();
    });
  }

  protected show(value: string | null | undefined): string { return value?.trim() ? value : 'Sin registrar'; }

  /** Spec 034 · CA-5: descarta lo escrito y vuelve a la lectura. */
  protected cancel() {
    this.resetForm();
    this.submitted.set(false);
    this.serverErrors.set({});
    this.editing.set(null);
  }

  private resetForm() {
    const p = this.profile.value()?.data;
    if (!p) return;
    this.form.reset({
      name: p.name, legal_name: p.legal_name, rfc: p.rfc ?? '', email: p.email ?? '', phone: p.phone ?? '',
      city: p.city ?? '', address: p.address ?? '', categories: p.categories.map((c) => c.value), description: p.description ?? '',
    });
  }

  protected async save() {
    this.submitted.set(true);
    this.serverErrors.set({});
    if (this.form.invalid) return;
    this.saving.set(true);
    try {
      const v = this.form.getRawValue();
      await firstValueFrom(this.api.updateProfile({ ...v, rfc: v.rfc.toUpperCase() }));
      this.form.markAsPristine();
      this.profile.reload();
      this.editing.set(null);
      this.toast.success('Perfil actualizado.');
    } catch (e) {
      const err = toApiError(e);
      this.serverErrors.set(err.fields);
      if (!Object.keys(err.fields).length) this.toast.error(err.message);
    } finally {
      this.saving.set(false);
    }
  }
}
