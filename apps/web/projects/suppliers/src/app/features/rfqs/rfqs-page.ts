import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucideBuilding2, LucideCalendarClock, LucideInbox } from '@lucide/angular';
import {
  MoneyPipe, RelativePipe, SdDatePipe, SdEmptyState, SdPageHeader, SdSkeleton, SdHelp,
  SdListToolbar, SdRecordList, SdRecordRow, SdPagination, pageSlice, onLiveChange, SdListControls, ListFilterState, DEFAULT_LIST_FILTERS, parseListFilters, listFilterParams, applyListFilters } from 'ui';
import { Router } from '@angular/router';
import { RFQ_FILTERS, RfqFilter, STATE_CLASS, SupplierRfqsApi, rfqMatchesFilter, supplierRfqState } from './rfqs.api';
import { filterByQuery } from '../../core/search';

@Component({
  selector: 'app-rfqs-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdListControls, SdPagination, SdHelp, SdPageHeader, SdSkeleton, SdEmptyState, SdListToolbar, SdRecordList, SdRecordRow,
    MoneyPipe, RelativePipe, SdDatePipe, LucideInbox, LucideCalendarClock],
  template: `
    <sd-page-header title="Cotizaciones" description="Lo que tus clientes quieren comprar. Responde antes de la fecha límite."><sd-help topic="rfqs" /></sd-page-header>

    <sd-list-toolbar [(search)]="query" [count]="rows().length ? filtered().length : undefined" countLabel="solicitudes" countLabelOne="solicitud"
      searchPlaceholder="Empresa, folio o título…" searchLabel="Buscar cotizaciones">
      <div toolbarFilters class="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
        @for (f of filters; track f.id) {
          <button type="button" (click)="filter.set(f.id)" [attr.aria-pressed]="filter() === f.id"
            class="rounded-full px-3 py-1.5 text-sm font-medium ring-1 ring-inset transition-colors"
            [class]="filter() === f.id ? 'bg-primary-600 text-white ring-primary-600' : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50'">
            {{ f.label }} <span class="tabular opacity-80">{{ counts()[f.id] }}</span>
          </button>
        }
      </div>
      <div toolbarFilters class="flex flex-wrap items-center gap-2"><sd-list-controls [state]="filterState()" [sortOptions]="sorts" (stateChange)="setFilters($event)" /></div>
    </sd-list-toolbar>

    @if (list.isLoading() && !list.hasValue()) {
      <div class="space-y-px overflow-hidden rounded-[var(--radius-card)] border border-slate-200">
        @for (i of [1,2,3]; track i) { <sd-skeleton class="h-[72px] rounded-none" /> }
      </div>
    } @else if (rows().length === 0) {
      <sd-empty-state title="Sin solicitudes por ahora" description="Cuando una empresa cliente te pida cotización, aparecerá aquí y te avisaremos por correo.">
        <svg emptyIcon lucideInbox size="22"></svg>
      </sd-empty-state>
    } @else if (filtered().length === 0) {
      <sd-empty-state [title]="hasListFilters() ? 'Sin resultados con estos filtros' : 'Sin resultados'" [description]="query().trim() ? 'Ninguna solicitud coincide con «' + query() + '».' : 'No tienes solicitudes en este filtro.'">
        <svg emptyIcon lucideInbox size="22"></svg>
        <button emptyAction class="mt-4 text-sm font-medium text-primary-700 hover:underline" type="button" (click)="query.set(''); filter.set('todas'); clearFilters()">Ver todas</button>
      </sd-empty-state>
    } @else {
      <sd-record-list>
        @for (r of pageRows(); track r.id) {
          <sd-record-row
            [link]="['/rfqs', r.id]"
            [icon]="buildingIcon"
            [eyebrow]="r.company.name + ' · ' + r.folio"
            [title]="r.title"
          >
            <span rowMeta class="flex items-center gap-1" [class]="r.accepting_quotes && !r.quotation ? 'text-orange-600' : ''">
              <svg lucideCalendarClock size="13" aria-hidden="true"></svg>
              {{ r.accepting_quotes ? 'Cierra ' + (r.due_at | relative) : 'Cerró el ' + (r.due_at | sdDate) }}
              · {{ r.items_count }} artículos
            </span>
            <div rowTrailing class="flex items-center gap-2">
              @if (r.quotation) {
                <span class="tabular text-sm font-semibold text-navy-900">{{ r.quotation.total | money }}</span>
              }
              <span [class]="'rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ' + cls(r)">{{ state(r).label }}</span>
            </div>
          </sd-record-row>
        }
      </sd-record-list>
      <sd-pagination class="mt-4 rounded-xl border border-slate-200 bg-white" [page]="page()" [total]="filtered().length" [perPage]="perPage" label="solicitudes" (pageChange)="go($event)" />
    }
  `,
})
export class RfqsPage {
  protected readonly buildingIcon = LucideBuilding2;
  private readonly api = inject(SupplierRfqsApi);
  /** Spec 044: orden y fecha persistidos en la URL. */
  readonly pagina = input<string>();
  readonly orden = input<string>();
  readonly fecha = input<string>();
  readonly desde = input<string>();
  readonly hasta = input<string>();
  private readonly router = inject(Router);
  protected readonly filterState = computed(() => parseListFilters({ orden: this.orden(), fecha: this.fecha(), desde: this.desde(), hasta: this.hasta() }));
  protected readonly hasListFilters = computed(() => this.filterState().sort !== 'recent' || !!this.filterState().range);
  protected setFilters(s: ListFilterState) { void this.router.navigate([], { queryParams: { ...listFilterParams(s), pagina: null }, queryParamsHandling: 'merge' }); }
  protected go(page: number) { void this.router.navigate([], { queryParams: { pagina: page > 1 ? page : null }, queryParamsHandling: 'merge' }); }
  protected readonly perPage = 20;
  /** Se ajusta a la última página cuando la búsqueda o el filtro dejan menos resultados. */
  protected readonly page = computed(() => Math.min(Number(this.pagina() ?? 1) || 1, Math.max(Math.ceil(this.filtered().length / this.perPage), 1)));
  protected readonly pageRows = computed(() => pageSlice(this.filtered(), this.page(), this.perPage));
  protected clearFilters() { this.setFilters(DEFAULT_LIST_FILTERS); }
  protected readonly sorts = ['recent', 'oldest', 'name_asc', 'name_desc', 'amount_desc', 'amount_asc'] as const;

  protected readonly list = rxResource({ stream: () => this.api.list() });
  /** Spec 039: se actualiza con avisos nuevos. */
  private readonly live = onLiveChange(['rfq_', 'quotation_'], () => this.list.reload());
  protected readonly rows = computed(() => this.list.value()?.data ?? []);
  protected readonly query = signal('');
  protected readonly filters = RFQ_FILTERS;
  protected readonly filter = signal<RfqFilter>('todas');
  protected readonly counts = computed(() => Object.fromEntries(
    RFQ_FILTERS.map((f) => [f.id, this.rows().filter((r) => rfqMatchesFilter(r, f.id)).length]),
  ) as Record<RfqFilter, number>);
  protected readonly filtered = computed(() =>
    applyListFilters(
      filterByQuery(this.rows().filter((r) => rfqMatchesFilter(r, this.filter())), this.query(), (r) => [r.company.name, r.folio, r.title]),
      this.filterState(), { date: (r) => r.created_at, name: (r) => r.company.name, amount: (r) => r.quotation?.total },
    ),
  );
  protected readonly state = supplierRfqState;
  protected cls(r: Parameters<typeof supplierRfqState>[0]) { return STATE_CLASS[supplierRfqState(r).tone]; }
}
