import { ChangeDetectionStrategy, Component, computed, inject, input, model, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { SdButton, SdField, SdInput, SdModal, ToastService, toApiError, SdCharCount } from 'ui';
import { SuppliersApi } from '../suppliers/suppliers.api';
import { SourcingApi } from './sourcing.api';

function defaultDue(): string {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  d.setHours(18, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T18:00`;
}

/** Crear RFQ desde una solicitud aprobada: proveedores activos + fecha límite. */
@Component({
  selector: 'app-new-rfq-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdCharCount, FormsModule, RouterLink, SdModal, SdButton, SdField, SdInput],
  template: `
    <sd-modal title="Solicitar cotizaciones" [description]="'Para ' + requestFolio() + ' · ' + requestTitle()" [(open)]="open">
      <div class="space-y-5">
        <fieldset>
          <legend class="mb-2 text-sm font-medium text-slate-800">Proveedores a invitar <span class="text-danger-600" aria-hidden="true">*</span></legend>
          @if (suppliers.isLoading()) {
            <p class="text-sm text-slate-500">Cargando proveedores…</p>
          } @else if (active().length === 0) {
            <p class="rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-800">
              No tienes proveedores activos. <a routerLink="/proveedores" [queryParams]="{ vista: 'directory' }" class="font-semibold underline">Invita uno desde el directorio</a>.
            </p>
          } @else {
            <div class="max-h-60 space-y-2 overflow-y-auto pr-1">
              @for (s of active(); track s.id) {
                <label class="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3.5 transition-colors hover:border-slate-300 hover:bg-slate-50 has-checked:border-primary-600 has-checked:bg-primary-50/60 has-checked:ring-1 has-checked:ring-primary-600">
                  <input type="checkbox" class="mt-0.5" [checked]="selected().includes(s.id)" (change)="toggle(s.id)" />
                  <span class="min-w-0">
                    <span class="block text-sm font-medium text-navy-900">{{ s.name }}</span>
                    <span class="block truncate text-xs text-slate-500">{{ categoriesOf(s) }}{{ s.city ? ' · ' + s.city : '' }}</span>
                  </span>
                </label>
              }
            </div>
            <p class="mt-2 text-xs text-slate-500 tabular">{{ selected().length }} de {{ active().length }} seleccionados · Recomendado: 3 o más para comparar.</p>
          }
          @if (errors()['supplier_ids']) { <p class="mt-1.5 text-sm text-danger-600" role="alert">{{ errors()['supplier_ids'] }}</p> }
        </fieldset>

        <sd-field label="Fecha límite para cotizar" for="due" [required]="true" [error]="errors()['due_at']" hint="Después de esta fecha los proveedores ya no podrán enviar cotización.">
          <input sdInput id="due" type="datetime-local" [(ngModel)]="due" />
        </sd-field>

        <sd-field label="Indicaciones para los proveedores" for="notes" hint="Opcional. Ej. lugar de entrega, flete, horario de descarga.">
          <textarea sdInput id="notes" rows="2" maxlength="2000" [(ngModel)]="notes"></textarea>
          <sd-char-count [value]="notes" [max]="2000" />
        </sd-field>
      </div>
      <ng-container modalActions>
        <button sdButton variant="secondary" type="button" (click)="open.set(false)">Cancelar</button>
        <button sdButton type="button" [loading]="saving()" [disabled]="selected().length === 0" (click)="submit()">
          Enviar a {{ selected().length }} {{ selected().length === 1 ? 'proveedor' : 'proveedores' }}
        </button>
      </ng-container>
    </sd-modal>
  `,
})
export class NewRfqModal {
  readonly requestId = input.required<number>();
  readonly requestFolio = input.required<string>();
  readonly requestTitle = input.required<string>();
  readonly open = model(false);

  private readonly suppliersApi = inject(SuppliersApi);
  private readonly api = inject(SourcingApi);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly suppliers = rxResource({ params: () => this.open() || undefined, stream: () => this.suppliersApi.mine() });
  protected readonly active = computed(() => (this.suppliers.value()?.data ?? []).filter((s) => s.link?.status === 'active'));
  protected readonly selected = signal<number[]>([]);
  protected readonly saving = signal(false);
  protected readonly errors = signal<Record<string, string>>({});
  protected due = defaultDue();
  protected notes = '';

  protected categoriesOf(s: { categories: { label: string }[] }) { return s.categories.map((c) => c.label).join(', '); }
  protected toggle(id: number) {
    this.selected.update((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  }

  protected async submit() {
    this.saving.set(true);
    this.errors.set({});
    try {
      const res = await firstValueFrom(this.api.create({
        purchase_request_id: this.requestId(),
        due_at: new Date(this.due).toISOString(),
        notes: this.notes.trim() || undefined,
        supplier_ids: this.selected(),
      }));
      this.open.set(false);
      this.toast.success(`${res.data.folio} enviada. Te avisaremos cuando lleguen las cotizaciones.`);
      await this.router.navigate(['/cotizaciones', res.data.id]);
    } catch (e) {
      const err = toApiError(e);
      this.errors.set(err.fields);
      if (!Object.keys(err.fields).length) this.toast.error(err.message);
    } finally {
      this.saving.set(false);
    }
  }
}
