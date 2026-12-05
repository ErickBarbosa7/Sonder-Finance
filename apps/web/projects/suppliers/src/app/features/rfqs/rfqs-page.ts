import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucideBuilding2, LucideCalendarClock, LucideInbox } from '@lucide/angular';
import {
  MoneyPipe, RelativePipe, SdDatePipe, SdEmptyState, SdPageHeader, SdSkeleton, SdHelp,
  SdListToolbar, SdRecordList, SdRecordRow, onLiveChange } from 'ui';
import { RFQ_FILTERS, RfqFilter, STATE_CLASS, SupplierRfqsApi, rfqMatchesFilter, supplierRfqState } from './rfqs.api';
import { filterByQuery } from '../../core/search';

@Component({
  selector: 'app-rfqs-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdHelp, SdPageHeader, SdSkeleton, SdEmptyState, SdListToolbar, SdRecordList, SdRecordRow,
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
      <sd-empty-state title="Sin resultados" [description]="query().trim() ? 'Ninguna solicitud coincide con «' + query() + '».' : 'No tienes solicitudes en este filtro.'">
        <svg emptyIcon lucideInbox size="22"></svg>
        <button emptyAction class="mt-4 text-sm font-medium text-primary-700 hover:underline" type="button" (click)="query.set(''); filter.set('todas')">Ver todas</button>
      </sd-empty-state>
    } @else {
      <sd-record-list>
        @for (r of filtered(); track r.id) {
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
    }
  `,
})
export class RfqsPage {
  protected readonly buildingIcon = LucideBuilding2;
  private readonly api = inject(SupplierRfqsApi);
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
    filterByQuery(this.rows().filter((r) => rfqMatchesFilter(r, this.filter())), this.query(), (r) => [r.company.name, r.folio, r.title]),
  );
  protected readonly state = supplierRfqState;
  protected cls(r: Parameters<typeof supplierRfqState>[0]) { return STATE_CLASS[supplierRfqState(r).tone]; }
}
