import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucideBuilding2, LucideCalendarClock, LucideInbox } from '@lucide/angular';
import {
  MoneyPipe, RelativePipe, SdDatePipe, SdEmptyState, SdPageHeader, SdSkeleton, SdHelp,
  SdListToolbar, SdRecordList, SdRecordRow,
} from 'ui';
import { STATE_CLASS, SupplierRfqsApi, supplierRfqState } from './rfqs.api';
import { filterByQuery } from '../../core/search';

@Component({
  selector: 'app-rfqs-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdHelp, SdPageHeader, SdSkeleton, SdEmptyState, SdListToolbar, SdRecordList, SdRecordRow,
    MoneyPipe, RelativePipe, SdDatePipe, LucideInbox, LucideBuilding2, LucideCalendarClock],
  template: `
    <sd-page-header title="Cotizaciones" description="Lo que tus clientes quieren comprar. Responde antes de la fecha límite."><sd-help topic="rfqs" /></sd-page-header>

    <sd-list-toolbar [(search)]="query" [count]="rows().length ? filtered().length : undefined" countLabel="solicitudes"
      searchPlaceholder="Empresa, folio o título…" searchLabel="Buscar cotizaciones" />

    @if (list.isLoading() && !list.hasValue()) {
      <div class="space-y-px overflow-hidden rounded-[var(--radius-card)] border border-slate-200">
        @for (i of [1,2,3]; track i) { <sd-skeleton class="h-[72px] rounded-none" /> }
      </div>
    } @else if (rows().length === 0) {
      <sd-empty-state title="Sin solicitudes por ahora" description="Cuando una empresa cliente te pida cotización, aparecerá aquí y te avisaremos por correo.">
        <svg emptyIcon lucideInbox size="22"></svg>
      </sd-empty-state>
    } @else if (filtered().length === 0) {
      <sd-empty-state title="Sin resultados" [description]="'Ninguna solicitud coincide con «' + query() + '».'">
        <svg emptyIcon lucideInbox size="22"></svg>
        <button emptyAction class="mt-4 text-sm font-medium text-primary-700 hover:underline" type="button" (click)="query.set('')">Limpiar búsqueda</button>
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
  protected readonly rows = computed(() => this.list.value()?.data ?? []);
  protected readonly query = signal('');
  protected readonly filtered = computed(() =>
    filterByQuery(this.rows(), this.query(), (r) => [r.company.name, r.folio, r.title]),
  );
  protected readonly state = supplierRfqState;
  protected cls(r: Parameters<typeof supplierRfqState>[0]) { return STATE_CLASS[supplierRfqState(r).tone]; }
}
