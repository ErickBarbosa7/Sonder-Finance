import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { LucidePackage } from '@lucide/angular';
import { MoneyPipe, SdButton, SdCard, SdDatePipe, SdEmptyState, SdPageHeader, SdSegmented, SdSkeleton, SdStatusBadge, SdTable, SdHelp, onLiveChange, SdListControls, SdPagination, ListFilterState, DEFAULT_LIST_FILTERS, parseListFilters, listFilterParams, listFilterApiParams } from 'ui';
import { OrdersApi } from './orders.api';

@Component({
  selector: 'app-orders-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdListControls, SdPagination, SdHelp, RouterLink, SdPageHeader, SdSegmented, SdCard, SdTable, SdSkeleton, SdEmptyState, SdButton, SdStatusBadge, SdDatePipe, MoneyPipe, LucidePackage],
  template: `
    @if (receiving()) {
      <sd-page-header title="Recepciones" [description]="received() ? 'Órdenes cuya mercancía ya llegó completa.' : 'Órdenes abiertas con mercancía por recibir. Abre una para registrar lo que llegó.'"><sd-help topic="receipts" /></sd-page-header>
      <div class="mb-4">
        <sd-segmented [options]="views" [value]="received() ? 'recibidas' : ''" (valueChange)="router.navigate([], { queryParams: { vista: $event || null, pagina: null }, queryParamsHandling: 'merge' })" />
      </div>
    } @else {
      <sd-page-header title="Órdenes de compra" description="Órdenes enviadas a proveedores y lo que ya se recibió."><sd-help topic="orders" /></sd-page-header>
      <div class="mb-4 flex flex-wrap items-center gap-3">
        <sd-segmented [options]="filters" [value]="estado() ?? ''" (valueChange)="router.navigate([], { queryParams: { estado: $event || null, pagina: null }, queryParamsHandling: 'merge' })" />
        <sd-list-controls [state]="filterState()" [sortOptions]="sorts" (stateChange)="setFilters($event)" />
      </div>
    }

    <sd-card [padded]="false">
      @if (list.isLoading() && !list.hasValue()) {
        <div class="space-y-3 p-5">@for (i of [1,2,3]; track i) { <sd-skeleton class="h-10" /> }</div>
      } @else if (rows().length === 0 && hasListFilters()) {
        <sd-empty-state title="Sin resultados con estos filtros" description="Cambia el orden o el rango de fechas.">
          <button sdButton variant="secondary" (click)="setFilters(clearState)">Limpiar filtros</button>
        </sd-empty-state>
      } @else if (rows().length === 0) {
        <sd-empty-state [title]="received() ? 'Aún no hay órdenes recibidas' : receiving() ? 'Nada por recibir' : 'Aún no hay órdenes de compra'" [description]="received() ? 'Cuando recibas todo lo de una orden, aparecerá aquí.' : 'Genera una desde una cotización adjudicada o con compra directa en una solicitud aprobada.'">
          <svg emptyIcon lucidePackage size="22"></svg>
          <a sdButton routerLink="/cotizaciones" [queryParams]="{ estado: 'awarded' }">Ver cotizaciones adjudicadas</a>
        </sd-empty-state>
      } @else {
        <div class="overflow-x-auto">
          <table sdTable>
            <thead><tr><th scope="col">Folio</th><th scope="col">Proveedor</th><th scope="col">Solicitud</th><th scope="col" class="text-right">Total</th><th scope="col">Creada</th><th scope="col">Estado</th></tr></thead>
            <tbody>
              @for (o of rows(); track o.id) {
                <tr class="clickable" tabindex="0" (click)="router.navigate(['/ordenes', o.id])" (keydown.enter)="router.navigate(['/ordenes', o.id])">
                  <td class="font-medium text-navy-900 tabular">{{ o.folio ?? 'Sin folio' }}</td>
                  <td class="font-medium text-slate-800">{{ o.supplier?.name ?? 'Sin proveedor' }}</td>
                  <td><p class="text-slate-800">{{ o.purchase_request?.title }}</p><p class="text-xs text-slate-500">{{ o.purchase_request?.folio }}</p></td>
                  <td class="text-right font-medium tabular">{{ o.total | money }}</td>
                  <td class="text-slate-600">{{ o.created_at | sdDate }}</td>
                  <td><sd-status-badge kind="order" [status]="o.status" /></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        @if (meta(); as m) {
          <sd-pagination [page]="m.current_page" [total]="m.total" [perPage]="m.per_page" label="órdenes" (pageChange)="go($event)" />
        }
      }
    </sd-card>
  `,
})
export class OrdersPage {
  readonly estado = input<string>();
  readonly pagina = input<string>();
  /** Spec 055: en Recepciones, `recibidas` lista las órdenes cerradas. */
  readonly vista = input<string>();
  readonly orden = input<string>();
  readonly fecha = input<string>();
  readonly desde = input<string>();
  readonly hasta = input<string>();
  protected readonly filterState = computed(() => parseListFilters({ orden: this.orden(), fecha: this.fecha(), desde: this.desde(), hasta: this.hasta() }));
  protected readonly hasListFilters = computed(() => this.filterState().sort !== 'recent' || !!this.filterState().range);
  protected setFilters(s: ListFilterState) { void this.router.navigate([], { queryParams: { ...listFilterParams(s), pagina: null }, queryParamsHandling: 'merge' }); }
  protected go(page: number) { void this.router.navigate([], { queryParams: { pagina: page > 1 ? page : null }, queryParamsHandling: 'merge' }); }
  protected readonly clearState = DEFAULT_LIST_FILTERS;
  protected readonly sorts = ['recent', 'oldest', 'name_asc', 'name_desc', 'amount_desc', 'amount_asc'] as const;
  /** Modo Recepciones: la API devuelve solo órdenes abiertas con mercancía por recibir (spec 052); las entregadas van primero. */
  readonly receiving = input(false);
  protected readonly received = computed(() => this.receiving() && this.vista() === 'recibidas');
  protected readonly views = [{ value: '', label: 'Pendientes' }, { value: 'recibidas', label: 'Recibidas' }];
  protected readonly router = inject(Router);
  private readonly api = inject(OrdersApi);
  protected readonly filters = [
    { value: '', label: 'Todas' }, { value: 'draft', label: 'Borradores' }, { value: 'issued', label: 'Emitidas' }, { value: 'accepted', label: 'Aceptadas' },
    { value: 'in_progress', label: 'En proceso' }, { value: 'delivered', label: 'Entregadas' }, { value: 'closed', label: 'Cerradas' }, { value: 'declined', label: 'Rechazadas por el proveedor' },
  ];
  protected readonly list = rxResource({ params: () => (this.received() ? { status: 'closed', extra: {}, page: Number(this.pagina() ?? 1) || 1 } : this.receiving() ? { status: '', extra: { pending_receipt: '1' }, page: Number(this.pagina() ?? 1) || 1 } : { status: this.estado() ?? '', extra: listFilterApiParams(this.filterState()), page: Number(this.pagina() ?? 1) || 1 }), stream: ({ params }) => this.api.list(params.status, params.extra, params.page) });
  protected readonly meta = computed(() => this.list.value()?.meta);
  /** Spec 039: se actualiza con avisos nuevos. */
  private readonly live = onLiveChange(['order_'], () => this.list.reload());
  protected readonly rows = computed(() => {
    const all = this.list.value()?.data ?? [];
    if (!this.receiving() || this.received()) return all;
    return [...all].sort((a, b) => Number(b.status === 'delivered') - Number(a.status === 'delivered'));
  });
}
