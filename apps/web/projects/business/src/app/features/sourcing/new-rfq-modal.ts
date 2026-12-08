import { ChangeDetectionStrategy, Component, computed, effect, inject, input, model, signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideSearch, LucideX } from '@lucide/angular';
import { firstValueFrom } from 'rxjs';
import { SdButton, SdField, SdInput, SdModal, ToastService, toApiError, SdCharCount } from 'ui';
import { SuppliersApi } from '../suppliers/suppliers.api';
import { SourcingApi } from './sourcing.api';
import { RECOMMENDED_SUPPLIERS, categoryCounts, filterSuppliers } from './supplier-picker';

function defaultDue(): string {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  d.setHours(18, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T18:00`;
}

/** Crear RFQ desde una solicitud aprobada: proveedores activos + fecha límite. Spec 068: búsqueda y filtros para muchos proveedores. */
@Component({
  selector: 'app-new-rfq-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdCharCount, FormsModule, RouterLink, SdModal, SdButton, SdField, SdInput, LucideSearch, LucideX],
  template: `
    <sd-modal size="lg" title="Solicitar cotizaciones" [description]="'Para ' + requestFolio() + ' · ' + requestTitle()" [(open)]="open">
      <div class="space-y-6">
        <fieldset>
          <legend class="mb-2 text-sm font-medium text-slate-800">Proveedores a invitar <span class="text-danger-600" aria-hidden="true">*</span></legend>
          @if (suppliers.isLoading()) {
            <p class="text-sm text-slate-500">Cargando proveedores…</p>
          } @else if (active().length === 0) {
            <p class="rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-800">
              No tienes proveedores activos. <a routerLink="/proveedores" [queryParams]="{ vista: 'directory' }" class="font-semibold underline">Invita uno desde el directorio</a>.
            </p>
          } @else {
            <div class="rounded-xl border border-slate-200">
              <div class="space-y-3 border-b border-slate-200 p-3">
                <div class="relative">
                  <svg lucideSearch size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true"></svg>
                  <input sdInput type="search" class="pl-9" placeholder="Buscar por nombre, ciudad o categoría" aria-label="Buscar proveedores"
                    [ngModel]="query()" (ngModelChange)="query.set($event)" />
                </div>
                @if (categories().length > 1) {
                  <div class="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Filtrar por categoría">
                    <button type="button" class="shrink-0 rounded-full border px-3 py-1 text-xs font-medium"
                      [class]="category() === null ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'"
                      [attr.aria-pressed]="category() === null" (click)="category.set(null)">
                      Todas <span class="tabular text-slate-500">{{ active().length }}</span>
                    </button>
                    @for (c of categories(); track c.value) {
                      <button type="button" class="shrink-0 rounded-full border px-3 py-1 text-xs font-medium"
                        [class]="category() === c.value ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'"
                        [attr.aria-pressed]="category() === c.value" (click)="category.set(category() === c.value ? null : c.value)">
                        {{ c.label }} <span class="tabular text-slate-500">{{ c.count }}</span>
                      </button>
                    }
                  </div>
                }
                <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span class="text-slate-500" aria-live="polite">{{ visible().length }} {{ visible().length === 1 ? 'proveedor' : 'proveedores' }}</span>
                  <span class="flex gap-3">
                    <button type="button" class="font-medium text-primary-700 hover:underline disabled:text-slate-400 disabled:no-underline" [disabled]="allVisibleSelected()" (click)="selectVisible()">Seleccionar visibles</button>
                    <button type="button" class="font-medium text-slate-600 hover:underline disabled:text-slate-400 disabled:no-underline" [disabled]="selected().length === 0" (click)="selected.set([])">Quitar selección</button>
                  </span>
                </div>
              </div>

              @if (selectedSuppliers().length) {
                <ul class="flex flex-wrap gap-1.5 border-b border-slate-200 bg-slate-50 p-3" aria-label="Proveedores seleccionados">
                  @for (s of selectedSuppliers(); track s.id) {
                    <li class="inline-flex items-center gap-1 rounded-full bg-primary-50 py-0.5 pl-2.5 pr-1 text-xs font-medium text-primary-700">
                      {{ s.name }}
                      <button type="button" class="grid size-5 place-items-center rounded-full hover:bg-primary-100" [attr.aria-label]="'Quitar ' + s.name" (click)="toggle(s.id)">
                        <svg lucideX size="12" aria-hidden="true"></svg>
                      </button>
                    </li>
                  }
                </ul>
              }

              <div class="max-h-64 overflow-y-auto">
                @for (s of visible(); track s.id) {
                  <label class="flex cursor-pointer items-start gap-3 border-b border-slate-100 px-3.5 py-3 last:border-b-0 hover:bg-slate-50 has-checked:bg-primary-50/60">
                    <input type="checkbox" class="mt-0.5" [checked]="isSelected(s.id)" (change)="toggle(s.id)" />
                    <span class="min-w-0">
                      <span class="block text-sm font-medium text-navy-900">{{ s.name }}</span>
                      <span class="block truncate text-xs text-slate-500">{{ categoriesOf(s) }}{{ s.city ? ' · ' + s.city : '' }}</span>
                    </span>
                  </label>
                } @empty {
                  <div class="px-4 py-8 text-center text-sm text-slate-500">
                    Ningún proveedor coincide.
                    <button type="button" class="ml-1 font-medium text-primary-700 hover:underline" (click)="clearFilters()">Limpiar filtros</button>
                  </div>
                }
              </div>
            </div>
            <p class="mt-2 text-xs tabular" [class]="selected().length >= recommended ? 'text-success-700' : 'text-slate-500'">
              @if (selected().length >= recommended) {
                {{ selected().length }} seleccionados: tendrás con qué comparar.
              } @else {
                {{ selected().length }} de {{ active().length }} seleccionados · Recomendado: {{ recommended }} o más para comparar.
              }
            </p>
          }
          @if (errors()['supplier_ids']) { <p class="mt-1.5 text-sm text-danger-600" role="alert">{{ errors()['supplier_ids'] }}</p> }
        </fieldset>

        <div class="grid gap-6 sm:grid-cols-2">
          <sd-field label="Fecha límite para cotizar" for="due" [required]="true" [error]="errors()['due_at']" hint="Después de esta fecha los proveedores ya no podrán enviar cotización.">
            <input sdInput id="due" type="datetime-local" [(ngModel)]="due" />
          </sd-field>

          <sd-field label="Indicaciones para los proveedores" for="notes" hint="Opcional. Ej. lugar de entrega, flete, horario de descarga.">
            <textarea sdInput id="notes" rows="2" maxlength="2000" [(ngModel)]="notes"></textarea>
            <sd-char-count [value]="notes" [max]="2000" />
          </sd-field>
        </div>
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
  /** Spec 074 · CA-3: proveedores e indicaciones de una cotización cancelada. */
  readonly initialSupplierIds = input<number[]>([]);
  readonly initialNotes = input<string | null>(null);

  private readonly suppliersApi = inject(SuppliersApi);
  private readonly api = inject(SourcingApi);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly recommended = RECOMMENDED_SUPPLIERS;
  protected readonly suppliers = rxResource({ params: () => this.open() || undefined, stream: () => this.suppliersApi.mine() });
  protected readonly active = computed(() => (this.suppliers.value()?.data ?? []).filter((s) => s.link?.status === 'active'));
  protected readonly query = signal('');
  protected readonly category = signal<string | null>(null);
  protected readonly categories = computed(() => categoryCounts(this.active()));
  protected readonly visible = computed(() => filterSuppliers(this.active(), this.query(), this.category()));
  protected readonly selected = signal<number[]>([]);
  protected readonly selectedSuppliers = computed(() => this.active().filter((s) => this.selected().includes(s.id)));
  protected readonly allVisibleSelected = computed(() => this.visible().every((s) => this.selected().includes(s.id)));
  protected readonly saving = signal(false);
  protected readonly errors = signal<Record<string, string>>({});
  protected due = defaultDue();
  protected notes = '';

  constructor() {
    // Al reabrir el modal se empieza sin filtros.
    effect(() => { if (this.open()) untracked(() => { this.clearFilters(); if (this.initialNotes()) this.notes = this.initialNotes()!; }); });
    // Marca a los proveedores previos que sigan activos, en cuanto carga la lista.
    effect(() => {
      const active = this.active();
      const initial = this.initialSupplierIds();
      if (!this.open() || !initial.length || !active.length) return;
      untracked(() => { if (this.selected().length === 0) this.selected.set(active.filter((s) => initial.includes(s.id)).map((s) => s.id)); });
    });
  }

  protected categoriesOf(s: { categories: { label: string }[] }) { return s.categories.map((c) => c.label).join(', '); }
  protected isSelected(id: number) { return this.selected().includes(id); }
  protected toggle(id: number) {
    this.selected.update((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  }
  protected selectVisible() {
    this.selected.update((l) => [...new Set([...l, ...this.visible().map((s) => s.id)])]);
  }
  protected clearFilters() {
    this.query.set('');
    this.category.set(null);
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
