import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { LucidePackage } from '@lucide/angular';
import { MoneyPipe, SdButton, SdCard, SdDatePipe, SdEmptyState, SdPageHeader, SdSegmented, SdSkeleton, SdStatusBadge, SdTable, SdHelp, onLiveChange } from 'ui';
import { OrdersApi } from './orders.api';

@Component({
  selector: 'app-orders-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdHelp, RouterLink, SdPageHeader, SdSegmented, SdCard, SdTable, SdSkeleton, SdEmptyState, SdButton, SdStatusBadge, SdDatePipe, MoneyPipe, LucidePackage],
  template: `
    @if (receiving()) {
      <sd-page-header title="Recepciones" description="Órdenes abiertas con mercancía por recibir. Abre una para registrar lo que llegó."><sd-help topic="receipts" /></sd-page-header>
    } @else {
      <sd-page-header title="Órdenes de compra" description="Órdenes enviadas a proveedores y lo que ya se recibió."><sd-help topic="orders" /></sd-page-header>
      <sd-segmented class="mb-4" [options]="filters" [value]="estado() ?? ''" (valueChange)="router.navigate([], { queryParams: { estado: $event || null } })" />
    }

    <sd-card [padded]="false">
      @if (list.isLoading() && !list.hasValue()) {
        <div class="space-y-3 p-5">@for (i of [1,2,3]; track i) { <sd-skeleton class="h-10" /> }</div>
      } @else if (rows().length === 0) {
        <sd-empty-state [title]="receiving() ? 'Nada por recibir' : 'Aún no hay órdenes de compra'" description="Genera una desde una cotización adjudicada o con compra directa en una solicitud aprobada.">
          <svg emptyIcon lucidePackage size="22"></svg>
          <a sdButton routerLink="/cotizaciones" [queryParams]="{ estado: 'awarded' }">Ver cotizaciones adjudicadas</a>
        </sd-empty-state>
      } @else {
        <div class="overflow-x-auto">
          <table sdTable>
            <thead><tr><th scope="col">Folio</th><th scope="col">Proveedor</th><th scope="col">Solicitud</th><th scope="col" class="text-right">Total</th><th scope="col">Emitida</th><th scope="col">Estado</th></tr></thead>
            <tbody>
              @for (o of rows(); track o.id) {
                <tr class="clickable" tabindex="0" (click)="router.navigate(['/ordenes', o.id])" (keydown.enter)="router.navigate(['/ordenes', o.id])">
                  <td class="font-medium text-navy-900 tabular">{{ o.folio }}</td>
                  <td class="font-medium text-slate-800">{{ o.supplier?.name }}</td>
                  <td><p class="text-slate-800">{{ o.purchase_request?.title }}</p><p class="text-xs text-slate-500">{{ o.purchase_request?.folio }}</p></td>
                  <td class="text-right font-medium tabular">{{ o.total | money }}</td>
                  <td class="text-slate-600">{{ o.created_at | sdDate }}</td>
                  <td><sd-status-badge [status]="o.status" /></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </sd-card>
  `,
})
export class OrdersPage {
  readonly estado = input<string>();
  /** Modo Recepciones: solo órdenes abiertas, entregadas primero. */
  readonly receiving = input(false);
  protected readonly router = inject(Router);
  private readonly api = inject(OrdersApi);
  protected readonly filters = [
    { value: '', label: 'Todas' }, { value: 'issued', label: 'Emitidas' }, { value: 'accepted', label: 'Aceptadas' },
    { value: 'in_progress', label: 'En proceso' }, { value: 'delivered', label: 'Entregadas' }, { value: 'closed', label: 'Cerradas' },
  ];
  protected readonly list = rxResource({ params: () => (this.receiving() ? '' : this.estado() ?? ''), stream: ({ params }) => this.api.list(params) });
  /** Spec 039: se actualiza con avisos nuevos. */
  private readonly live = onLiveChange(['order_'], () => this.list.reload());
  protected readonly rows = computed(() => {
    const all = this.list.value()?.data ?? [];
    if (!this.receiving()) return all;
    return all.filter((o) => o.status !== 'closed').sort((a, b) => Number(b.status === 'delivered') - Number(a.status === 'delivered'));
  });
}
