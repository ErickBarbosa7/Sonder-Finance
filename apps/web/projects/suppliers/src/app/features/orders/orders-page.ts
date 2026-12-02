import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucidePackage } from '@lucide/angular';
import {
  MoneyPipe, SdDatePipe, SdEmptyState, SdPageHeader, SdSkeleton, SdStatusBadge, SdHelp,
  SdListToolbar, SdRecordList, SdRecordRow,
} from 'ui';
import { SupplierOrdersApi } from './orders.api';
import { filterByQuery } from '../../core/search';

@Component({
  selector: 'app-orders-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdHelp, SdPageHeader, SdSkeleton, SdEmptyState, SdStatusBadge, SdListToolbar, SdRecordList, SdRecordRow,
    MoneyPipe, SdDatePipe, LucidePackage],
  template: `
    <sd-page-header title="Órdenes de compra" description="Órdenes que tus clientes te enviaron. Acepta y avisa cuando entregues."><sd-help topic="orders" /></sd-page-header>

    <sd-list-toolbar [(search)]="query" [count]="rows().length ? filtered().length : undefined" countLabel="órdenes"
      searchPlaceholder="Empresa, folio o título…" searchLabel="Buscar órdenes" />

    @if (list.isLoading() && !list.hasValue()) {
      <div class="space-y-px overflow-hidden rounded-[var(--radius-card)] border border-slate-200">
        @for (i of [1,2,3]; track i) { <sd-skeleton class="h-[72px] rounded-none" /> }
      </div>
    } @else if (rows().length === 0) {
      <sd-empty-state title="Sin órdenes por ahora" description="Cuando un cliente elija tu cotización y emita la orden, aparecerá aquí.">
        <svg emptyIcon lucidePackage size="22"></svg>
      </sd-empty-state>
    } @else if (filtered().length === 0) {
      <sd-empty-state title="Sin resultados" [description]="'Ninguna orden coincide con «' + query() + '».'">
        <svg emptyIcon lucidePackage size="22"></svg>
        <button emptyAction class="mt-4 text-sm font-medium text-primary-700 hover:underline" type="button" (click)="query.set('')">Limpiar búsqueda</button>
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
  protected readonly rows = computed(() => this.list.value()?.data ?? []);
  protected readonly query = signal('');
  protected readonly filtered = computed(() =>
    filterByQuery(this.rows(), this.query(), (o) => [o.company?.name, o.folio, o.purchase_request?.title]),
  );
}
