import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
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
      <form [formGroup]="form" (ngSubmit)="save()" novalidate>
        <sd-card>
          <app-company-fields [form]="form" [submitted]="submitted()" [serverErrors]="serverErrors()" />
          <div class="mt-6 flex justify-end border-t border-slate-100 pt-5">
            <button sdButton type="submit" [loading]="saving()" [disabled]="form.pristine">Guardar cambios</button>
          </div>
        </sd-card>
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
  protected readonly submitted = signal(false);
  protected readonly serverErrors = signal<Record<string, string>>({});

  constructor() {
    effect(() => {
      const p = this.profile.value()?.data;
      if (!p) return;
      this.form.reset({
        name: p.name, legal_name: p.legal_name, rfc: p.rfc ?? '', email: p.email ?? '', phone: p.phone ?? '',
        city: p.city ?? '', address: p.address ?? '', categories: p.categories.map((c) => c.value), description: p.description ?? '',
      });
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
