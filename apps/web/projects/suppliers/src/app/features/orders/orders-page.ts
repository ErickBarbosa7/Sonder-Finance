import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucidePackage } from '@lucide/angular';
import {
  MoneyPipe, SdDatePipe, SdEmptyState, SdPageHeader, SdSkeleton, SdStatusBadge, SdHelp,
  SdListToolbar, SdRecordList, SdRecordRow, onLiveChange } from 'ui';
import { ORDER_FILTERS, OrderFilter, SupplierOrder, SupplierOrdersApi, isLate, orderMatchesFilter, promisedAt } from './orders.api';
import { filterByQuery } from '../../core/search';

@Component({
  selector: 'app-orders-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdHelp, SdPageHeader, SdSkeleton, SdEmptyState, SdStatusBadge, SdListToolbar, SdRecordList, SdRecordRow,
    MoneyPipe, SdDatePipe, LucidePackage],
  template: `
    <sd-page-header title="Órdenes de compra" description="Órdenes que tus clientes te enviaron. Acepta y avisa cuando entregues."><sd-help topic="orders" /></sd-page-header>

    <sd-list-toolbar [(search)]="query" [count]="rows().length ? filtered().length : undefined" countLabel="órdenes"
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
      <sd-empty-state title="Sin resultados" [description]="query().trim() ? 'Ninguna orden coincide con «' + query() + '».' : 'No tienes órdenes en este filtro.'">
        <svg emptyIcon lucidePackage size="22"></svg>
        <button emptyAction class="mt-4 text-sm font-medium text-primary-700 hover:underline" type="button" (click)="query.set(''); filter.set('todas')">Ver todas</button>
      </sd-empty-state>
    } @else {
      <sd-record-list>
        @for (o of filtered(); track o.id) {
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
                <sd-status-badge [status]="o.status" />
              }
            </div>
          </sd-record-row>
        }
      </sd-record-list>
    }
  `,
})
export class OrdersPage {
  protected readonly packageIcon = LucidePackage;
  private readonly api = inject(SupplierOrdersApi);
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
    filterByQuery(this.rows().filter((o) => orderMatchesFilter(o, this.filter())), this.query(), (o) => [o.company?.name, o.folio, o.purchase_request?.title]),
  );
  protected due(o: SupplierOrder) { return promisedAt(o)?.toISOString() ?? null; }
  protected late(o: SupplierOrder) { return isLate(o); }
}
