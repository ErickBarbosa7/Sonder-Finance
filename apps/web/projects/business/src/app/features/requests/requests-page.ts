import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { LucideClipboardList, LucidePlus, LucideSearch } from '@lucide/angular';
import {
  MoneyPipe, RelativePipe, SdButton, SdCard, SdEmptyState, SdInput, SdPageHeader, SdPriorityBadge, SdSegmented, SdSkeleton,
  SdStatusBadge, SdTable, SegmentOption, SdHelp, AuthStore, onLiveChange, SdListControls, ListFilterState, DEFAULT_LIST_FILTERS, parseListFilters, listFilterParams, listFilterApiParams } from 'ui';
import { RequestsApi } from './requests.api';

const FILTERS: SegmentOption[] = [
  { value: '', label: 'Todas' },
  { value: 'pending', label: 'Pendientes' },
  { value: 'approved', label: 'Aprobadas' },
  { value: 'in_sourcing', label: 'En cotización' },
  { value: 'rejected', label: 'Rechazadas' },
];

@Component({
  selector: 'app-requests-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdListControls, RouterLink, LucidePlus, SdHelp, SdPageHeader, SdCard, SdTable, SdSkeleton, SdEmptyState, SdButton, SdInput, SdSegmented, SdStatusBadge, SdPriorityBadge,
    MoneyPipe, RelativePipe, LucideSearch, LucideClipboardList],
  template: `
    <sd-page-header title="Solicitudes de compra" description="Todo lo que tu equipo ha pedido, desde la app móvil o capturado por compras."><sd-help topic="requests" />
      @if (canCreate()) { <a sdButton routerLink="/solicitudes/nueva"><svg lucidePlus size="16" aria-hidden="true"></svg> Nueva solicitud</a> }
    </sd-page-header>

    <div class="mb-4 flex flex-wrap items-center gap-3">
      <sd-segmented [options]="filters" [value]="status()" (valueChange)="setQuery({ estado: $event || null, pagina: null })" />
      <label class="relative ml-auto w-full max-w-xs">
        <span class="sr-only">Buscar por folio o título</span>
        <svg lucideSearch size="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true"></svg>
        <input sdInput type="search" class="pl-9" placeholder="Buscar folio o título" [value]="search()"
          (input)="searchDraft.set($any($event.target).value)" />
      </label>
      <sd-list-controls [state]="filterState()" [sortOptions]="sorts" (stateChange)="setFilters($event)" />
    </div>

    <sd-card [padded]="false">
      @if (list.isLoading() && !list.hasValue()) {
        <div class="space-y-3 p-5">@for (i of [1,2,3,4,5]; track i) { <sd-skeleton class="h-10" /> }</div>
      } @else if (list.error()) {
        <sd-empty-state title="No pudimos cargar las solicitudes" description="Revisa tu conexión e inténtalo de nuevo.">
          <button sdButton variant="secondary" (click)="list.reload()">Reintentar</button>
        </sd-empty-state>
      } @else if (rows().length === 0 && hasListFilters()) {
        <sd-empty-state title="Sin resultados con estos filtros" description="Cambia el orden o el rango de fechas.">
          <button sdButton variant="secondary" (click)="setFilters(clearState)">Limpiar filtros</button>
        </sd-empty-state>
      } @else if (rows().length === 0) {
        <sd-empty-state title="No hay solicitudes" [description]="search() || status() ? 'Prueba con otro filtro o búsqueda.' : 'Cuando tu equipo pida algo desde la app, aparecerá aquí.'">
          <svg emptyIcon lucideClipboardList size="22"></svg>
        </sd-empty-state>
      } @else {
        <div class="overflow-x-auto">
          <table sdTable>
            <thead><tr>
              <th scope="col">Folio</th><th scope="col">Solicitud</th><th scope="col">Solicitante</th>
              <th scope="col">Estado</th><th scope="col" class="text-right">Estimado</th><th scope="col">Creada</th>
            </tr></thead>
            <tbody>
              @for (r of rows(); track r.id) {
                <tr class="clickable" tabindex="0" (click)="open(r.id)" (keydown.enter)="open(r.id)">
                  <td class="font-medium text-navy-900 tabular">{{ r.folio }}</td>
                  <td>
                    <p class="font-medium text-slate-800">{{ r.title }}</p>
                    <div class="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      {{ r.items_count }} {{ r.items_count === 1 ? 'artículo' : 'artículos' }}
                      @if (r.priority === 'urgent' || r.priority === 'high') { <sd-priority-badge [priority]="r.priority" /> }
                    </div>
                  </td>
                  <td>
                    <p>{{ r.requester?.name }}</p>
                    <p class="text-xs text-slate-500">{{ r.department?.name ?? '—' }}</p>
                  </td>
                  <td><sd-status-badge [status]="r.status" /></td>
                  <td class="text-right font-medium tabular">{{ r.total_estimated | money }}</td>
                  <td class="text-slate-500">{{ r.created_at | relative }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        @if (meta(); as m) {
          @if (m.last_page > 1) {
            <nav class="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm text-slate-500" aria-label="Paginación">
              <span class="tabular">Página {{ m.current_page }} de {{ m.last_page }} · {{ m.total }} solicitudes</span>
              <div class="flex gap-2">
                <button sdButton variant="secondary" size="sm" [disabled]="m.current_page <= 1" (click)="setQuery({ pagina: m.current_page - 1 })">Anterior</button>
                <button sdButton variant="secondary" size="sm" [disabled]="m.current_page >= m.last_page" (click)="setQuery({ pagina: m.current_page + 1 })">Siguiente</button>
              </div>
            </nav>
          }
        }
      }
    </sd-card>
  `,
})
export class RequestsPage {
  private readonly auth = inject(AuthStore);
  protected readonly canCreate = computed(() => this.auth.hasAnyRole('admin', 'buyer'));
  /** Filtros persistidos en la URL (docs/04-ux-ui.md). */
  readonly estado = input<string>();
  readonly q = input<string>();
  readonly pagina = input<string>();
  readonly orden = input<string>();
  readonly fecha = input<string>();
  readonly desde = input<string>();
  readonly hasta = input<string>();
  protected readonly clearState = DEFAULT_LIST_FILTERS;
  protected readonly sorts = ['recent', 'oldest', 'name_asc', 'name_desc', 'amount_desc', 'amount_asc'] as const;
  protected readonly filterState = computed(() => parseListFilters({ orden: this.orden(), fecha: this.fecha(), desde: this.desde(), hasta: this.hasta() }));
  protected readonly hasListFilters = computed(() => this.filterState().sort !== 'recent' || !!this.filterState().range);

  private readonly api = inject(RequestsApi);
  private readonly router = inject(Router);
  protected readonly filters = FILTERS;
  protected readonly status = computed(() => this.estado() ?? '');
  protected readonly search = computed(() => this.q() ?? '');
  protected readonly searchDraft = signal('');

  protected readonly list = rxResource({
    params: () => ({ status: this.status(), search: this.search(), page: Number(this.pagina() ?? 1), ...listFilterApiParams(this.filterState()) }),
    stream: ({ params }) => this.api.list(params),
  });
  protected readonly rows = computed(() => this.list.value()?.data ?? []);
  protected readonly meta = computed(() => this.list.value()?.meta);

  /** Spec 039: se actualiza con avisos nuevos. */
  private readonly live = onLiveChange(['request_'], () => this.list.reload());
  constructor() {
    // Debounce de la búsqueda antes de tocar la URL.
    let timer: ReturnType<typeof setTimeout> | undefined;
    effect(() => {
      const term = this.searchDraft();
      clearTimeout(timer);
      timer = setTimeout(() => { if (term !== this.search()) this.setQuery({ q: term || null, pagina: null }); }, 300);
    });
  }

  protected setQuery(params: Record<string, string | number | null>) {
    void this.router.navigate([], { queryParams: params, queryParamsHandling: 'merge' });
  }

  protected setFilters(s: ListFilterState) { this.setQuery({ ...listFilterParams(s), pagina: null }); }

  protected open(id: number) { void this.router.navigate(['/solicitudes', id]); }
}
