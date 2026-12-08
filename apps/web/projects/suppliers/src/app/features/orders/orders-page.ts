import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucidePackage } from '@lucide/angular';
import {
  MoneyPipe, SdDatePipe, SdEmptyState, SdPageHeader, SdSkeleton, SdStatusBadge, SdHelp,
  SdListToolbar, SdRecordList, SdRecordRow, SdPagination, pageSlice, onLiveChange, SdListControls, ListFilterState, DEFAULT_LIST_FILTERS, parseListFilters, listFilterParams, applyListFilters } from 'ui';
import { Router } from '@angular/router';
import { ORDER_FILTERS, OrderFilter, SupplierOrder, SupplierOrdersApi, isLate, orderMatchesFilter, promisedAt } from './orders.api';
import { filterByQuery } from '../../core/search';

@Component({
  selector: 'app-orders-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdListControls, SdPagination, SdHelp, SdPageHeader, SdSkeleton, SdEmptyState, SdStatusBadge, SdListToolbar, SdRecordList, SdRecordRow,
    MoneyPipe, SdDatePipe, LucidePackage],
  template: `
    <sd-page-header title="Órdenes de compra" description="Órdenes que tus clientes te enviaron. Acepta y avisa cuando entregues."><sd-help topic="orders" /></sd-page-header>

    <sd-list-toolbar [(search)]="query" [count]="rows().length ? filtered().length : undefined" countLabel="órdenes" countLabelOne="orden"
      searchPlaceholder="Empresa, folio o título…" searchLabel="Buscar órdenes">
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
      <sd-empty-state title="Sin órdenes por ahora" description="Cuando un cliente elija tu cotización y emita la orden, aparecerá aquí.">
        <svg emptyIcon lucidePackage size="22"></svg>
      </sd-empty-state>
    } @else if (filtered().length === 0) {
      <sd-empty-state [title]="hasListFilters() ? 'Sin resultados con estos filtros' : 'Sin resultados'" [description]="query().trim() ? 'Ninguna orden coincide con «' + query() + '».' : 'No tienes órdenes en este filtro.'">
        <svg emptyIcon lucidePackage size="22"></svg>
        <button emptyAction class="mt-4 text-sm font-medium text-primary-700 hover:underline" type="button" (click)="query.set(''); filter.set('todas'); clearFilters()">Ver todas</button>
      </sd-empty-state>
    } @else {
      <sd-record-list>
        @for (o of pageRows(); track o.id) {
          <sd-record-row
            [link]="['/ordenes', o.id]"
            [icon]="packageIcon"
            [eyebrow]="(o.company?.name ?? '') + ' · ' + o.folio"
            [title]="o.purchase_request?.title ?? o.folio"
            [meta]="'Recibida el ' + (o.created_at | sdDate)"
          >
            @if (due(o); as d) {
              <span rowMeta class="font-medium" [class]="late(o) ? 'text-danger-600' : 'text-slate-500'">
                {{ late(o) ? 'Atrasada · debía entregarse el ' : 'Entrega comprometida: ' }}{{ d | sdDate }}
              </span>
            }
            <div rowTrailing class="flex items-center gap-2">
              <span class="tabular text-sm font-semibold text-navy-900">{{ o.total | money }}</span>
              @if (o.status === 'issued') {
                <span class="rounded-full bg-warning-50 px-2.5 py-1 text-xs font-semibold text-warning-800 ring-1 ring-inset ring-warning-500/40">Por aceptar</span>
              } @else {
                <sd-status-badge kind="order" [status]="o.status" />
              }
            </div>
          </sd-record-row>
        }
      </sd-record-list>
      <sd-pagination class="mt-4 rounded-xl border border-slate-200 bg-white" [page]="page()" [total]="filtered().length" [perPage]="perPage" label="órdenes" (pageChange)="go($event)" />
    }
  `,
})
export class OrdersPage {
  protected readonly packageIcon = LucidePackage;
  private readonly api = inject(SupplierOrdersApi);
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
  private readonly live = onLiveChange(['order_'], () => this.list.reload());
  protected readonly rows = computed(() => this.list.value()?.data ?? []);
  protected readonly query = signal('');
  protected readonly filters = ORDER_FILTERS;
  protected readonly filter = signal<OrderFilter>('todas');
  protected readonly counts = computed(() => Object.fromEntries(
    ORDER_FILTERS.map((f) => [f.id, this.rows().filter((o) => orderMatchesFilter(o, f.id)).length]),
  ) as Record<OrderFilter, number>);
  protected readonly filtered = computed(() =>
    applyListFilters(
      filterByQuery(this.rows().filter((o) => orderMatchesFilter(o, this.filter())), this.query(), (o) => [o.company?.name, o.folio, o.purchase_request?.title]),
      this.filterState(), { date: (o) => o.created_at, name: (o) => o.company?.name, amount: (o) => o.total },
    ),
  );
  protected due(o: SupplierOrder) { return promisedAt(o)?.toISOString() ?? null; }
  protected late(o: SupplierOrder) { return isLate(o); }
}
