import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { LucideChevronRight, LucidePackage } from '@lucide/angular';
import { MoneyPipe, SdCard, SdDatePipe, SdEmptyState, SdPageHeader, SdSkeleton, SdStatusBadge, SdHelp } from 'ui';
import { SupplierOrdersApi } from './orders.api';

@Component({
  selector: 'app-orders-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdHelp, RouterLink, SdPageHeader, SdCard, SdSkeleton, SdEmptyState, SdStatusBadge, MoneyPipe, SdDatePipe, LucidePackage, LucideChevronRight],
  template: `
    <sd-page-header title="Órdenes de compra" description="Órdenes que tus clientes te enviaron. Acepta y avisa cuando entregues."><sd-help topic="orders" /></sd-page-header>

    @if (list.isLoading() && !list.hasValue()) {
      <div class="space-y-3">@for (i of [1,2,3]; track i) { <sd-skeleton class="h-24 rounded-xl" /> }</div>
    } @else if (rows().length === 0) {
      <sd-card><sd-empty-state title="Sin órdenes por ahora" description="Cuando un cliente elija tu cotización y emita la orden, aparecerá aquí.">
        <svg emptyIcon lucidePackage size="22"></svg>
      </sd-empty-state></sd-card>
    } @else {
      <ul class="space-y-3">
        @for (o of rows(); track o.id) {
          <li>
            <a [routerLink]="['/ordenes', o.id]" class="group flex flex-wrap items-center gap-4 rounded-[var(--radius-card)] border bg-white p-5 transition-shadow hover:shadow-md"
              [class]="o.status === 'issued' ? 'border-warning-500/50' : 'border-slate-200'">
              <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-600" aria-hidden="true"><svg lucidePackage size="20"></svg></span>
              <div class="min-w-0 flex-1">
                <p class="text-xs font-semibold text-slate-500">{{ o.company?.name }} · {{ o.folio }}</p>
                <p class="truncate text-base font-semibold text-navy-900">{{ o.purchase_request?.title }}</p>
                <p class="mt-0.5 text-sm text-slate-500">Recibida el {{ o.created_at | sdDate }}</p>
              </div>
              <div class="flex items-center gap-3">
                <span class="tabular text-sm font-semibold text-navy-900">{{ o.total | money }}</span>
                @if (o.status === 'issued') {
                  <span class="rounded-full bg-warning-50 px-2.5 py-1 text-xs font-semibold text-warning-800 ring-1 ring-inset ring-warning-500/40">Por aceptar</span>
                } @else { <sd-status-badge [status]="o.status" /> }
                <svg lucideChevronRight size="18" class="text-slate-300 group-hover:text-slate-500" aria-hidden="true"></svg>
              </div>
            </a>
          </li>
        }
      </ul>
    }
  `,
})
export class OrdersPage {
  private readonly api = inject(SupplierOrdersApi);
  protected readonly list = rxResource({ stream: () => this.api.list() });
  protected readonly rows = computed(() => this.list.value()?.data ?? []);
}
