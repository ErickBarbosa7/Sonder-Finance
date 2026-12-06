import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { LucideScale } from '@lucide/angular';
import { SdButton, SdCard, SdDatePipe, SdEmptyState, SdPageHeader, SdSegmented, SdSkeleton, SdStatusBadge, SdTable, SdHelp, onLiveChange, SdListControls, SdPagination, ListFilterState, DEFAULT_LIST_FILTERS, parseListFilters, listFilterParams, listFilterApiParams } from 'ui';
import { SourcingApi } from './sourcing.api';

@Component({
  selector: 'app-rfqs-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdListControls, SdPagination, SdHelp, RouterLink, SdPageHeader, SdSegmented, SdCard, SdTable, SdSkeleton, SdEmptyState, SdButton, SdStatusBadge, SdDatePipe, LucideScale],
  template: `
    <sd-page-header title="Cotizaciones" description="Solicitudes de cotización enviadas a proveedores. Abre una para comparar propuestas."><sd-help topic="rfqs" /></sd-page-header>
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <sd-segmented [options]="filters" [value]="estado() ?? ''" (valueChange)="router.navigate([], { queryParams: { estado: $event || null, pagina: null }, queryParamsHandling: 'merge' })" />
      <sd-list-controls [state]="filterState()" (stateChange)="setFilters($event)" />
    </div>

    <sd-card [padded]="false">
      @if (list.isLoading() && !list.hasValue()) {
        <div class="space-y-3 p-5">@for (i of [1,2,3]; track i) { <sd-skeleton class="h-10" /> }</div>
      } @else if (rows().length === 0 && hasListFilters()) {
        <sd-empty-state title="Sin resultados con estos filtros" description="Cambia el orden o el rango de fechas.">
          <button sdButton variant="secondary" (click)="setFilters(clearState)">Limpiar filtros</button>
        </sd-empty-state>
      } @else if (rows().length === 0) {
        <sd-empty-state title="Aún no hay solicitudes de cotización" description="Abre una solicitud aprobada y usa “Solicitar cotizaciones”.">
          <svg emptyIcon lucideScale size="22"></svg>
          <a sdButton routerLink="/solicitudes" [queryParams]="{ estado: 'approved' }">Ver solicitudes aprobadas</a>
        </sd-empty-state>
      } @else {
        <div class="overflow-x-auto">
          <table sdTable>
            <thead><tr><th scope="col">Folio</th><th scope="col">Solicitud</th><th scope="col">Respuestas</th><th scope="col">Fecha límite</th><th scope="col">Estado</th></tr></thead>
            <tbody>
              @for (r of rows(); track r.id) {
                <tr class="clickable" tabindex="0" (click)="router.navigate(['/cotizaciones', r.id])" (keydown.enter)="router.navigate(['/cotizaciones', r.id])">
                  <td class="font-medium text-navy-900 tabular">{{ r.folio }}</td>
                  <td><p class="font-medium text-slate-800">{{ r.purchase_request?.title }}</p><p class="text-xs text-slate-500">{{ r.purchase_request?.folio }}</p></td>
                  <td>
                    <div class="flex items-center gap-2">
                      <div class="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
                        <div class="h-full rounded-full bg-primary-600" [style.width.%]="(r.quotations_count ?? 0) / (r.invited_count || 1) * 100"></div>
                      </div>
                      <span class="tabular text-sm">{{ r.quotations_count }}/{{ r.invited_count }}</span>
                    </div>
                  </td>
                  <td [class]="r.accepting_quotes ? 'text-slate-700' : 'text-slate-400'">{{ r.due_at | sdDate: true }}</td>
                  <td><sd-status-badge [status]="r.status" /></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        @if (meta(); as m) {
          <sd-pagination [page]="m.current_page" [total]="m.total" [perPage]="m.per_page" label="cotizaciones" (pageChange)="go($event)" />
        }
      }
    </sd-card>
  `,
})
export class RfqsPage {
  readonly estado = input<string>();
  readonly pagina = input<string>();
  readonly orden = input<string>();
  readonly fecha = input<string>();
  readonly desde = input<string>();
  readonly hasta = input<string>();
  protected readonly filterState = computed(() => parseListFilters({ orden: this.orden(), fecha: this.fecha(), desde: this.desde(), hasta: this.hasta() }));
  protected readonly hasListFilters = computed(() => this.filterState().sort !== 'recent' || !!this.filterState().range);
  protected setFilters(s: ListFilterState) { void this.router.navigate([], { queryParams: { ...listFilterParams(s), pagina: null }, queryParamsHandling: 'merge' }); }
  protected go(page: number) { void this.router.navigate([], { queryParams: { pagina: page > 1 ? page : null }, queryParamsHandling: 'merge' }); }
  protected readonly clearState = DEFAULT_LIST_FILTERS;
  protected readonly router = inject(Router);
  private readonly api = inject(SourcingApi);
  protected readonly filters = [
    { value: '', label: 'Todas' }, { value: 'open', label: 'Abiertas' }, { value: 'awarded', label: 'Adjudicadas' }, { value: 'cancelled', label: 'Canceladas' },
  ];
  protected readonly list = rxResource({ params: () => ({ status: this.estado() ?? '', extra: listFilterApiParams(this.filterState()), page: Number(this.pagina() ?? 1) || 1 }), stream: ({ params }) => this.api.list(params.status, params.extra, params.page) });
  protected readonly meta = computed(() => this.list.value()?.meta);
  /** Spec 039: se actualiza con avisos nuevos. */
  private readonly live = onLiveChange(['quotation_', 'request_approved'], () => this.list.reload());
  protected readonly rows = computed(() => this.list.value()?.data ?? []);
}
