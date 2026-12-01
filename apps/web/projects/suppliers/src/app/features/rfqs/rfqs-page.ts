import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { LucideBuilding2, LucideCalendarClock, LucideInbox, LucideChevronRight } from '@lucide/angular';
import { MoneyPipe, RelativePipe, SdCard, SdDatePipe, SdEmptyState, SdPageHeader, SdSkeleton, SdHelp } from 'ui';
import { STATE_CLASS, SupplierRfqsApi, supplierRfqState } from './rfqs.api';

@Component({
  selector: 'app-rfqs-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdHelp, RouterLink, SdPageHeader, SdCard, SdSkeleton, SdEmptyState, MoneyPipe, RelativePipe, SdDatePipe,
    LucideInbox, LucideBuilding2, LucideCalendarClock, LucideChevronRight],
  template: `
    <sd-page-header title="Solicitudes de cotización" description="Lo que tus clientes quieren comprar. Responde antes de la fecha límite."><sd-help topic="rfqs" /></sd-page-header>

    @if (list.isLoading() && !list.hasValue()) {
      <div class="space-y-3">@for (i of [1,2,3]; track i) { <sd-skeleton class="h-24 rounded-xl" /> }</div>
    } @else if (rows().length === 0) {
      <sd-card><sd-empty-state title="Sin solicitudes por ahora" description="Cuando una empresa cliente te pida cotización, aparecerá aquí y te avisaremos por correo.">
        <svg emptyIcon lucideInbox size="22"></svg>
      </sd-empty-state></sd-card>
    } @else {
      <ul class="space-y-3">
        @for (r of rows(); track r.id) {
          <li>
            <a [routerLink]="['/rfqs', r.id]" class="group flex flex-wrap items-center gap-4 rounded-[var(--radius-card)] border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md">
              <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-600" aria-hidden="true"><svg lucideBuilding2 size="20"></svg></span>
              <div class="min-w-0 flex-1">
                <p class="text-xs font-semibold text-slate-500">{{ r.company.name }} · {{ r.folio }}</p>
                <p class="truncate text-base font-semibold text-navy-900">{{ r.title }}</p>
                <p class="mt-0.5 flex items-center gap-1 text-sm" [class]="r.accepting_quotes && !r.quotation ? 'text-orange-600' : 'text-slate-500'">
                  <svg lucideCalendarClock size="14" aria-hidden="true"></svg>
                  {{ r.accepting_quotes ? 'Cierra ' + (r.due_at | relative) : 'Cerró el ' + (r.due_at | sdDate) }} · {{ r.items_count }} artículos
                </p>
              </div>
              <div class="flex items-center gap-3">
                @if (r.quotation) { <span class="tabular text-sm font-semibold text-navy-900">{{ r.quotation.total | money }}</span> }
                <span [class]="'rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ' + cls(r)">{{ state(r).label }}</span>
                <svg lucideChevronRight size="18" class="text-slate-300 group-hover:text-slate-500" aria-hidden="true"></svg>
              </div>
            </a>
          </li>
        }
      </ul>
    }
  `,
})
export class RfqsPage {
  private readonly api = inject(SupplierRfqsApi);
  protected readonly list = rxResource({ stream: () => this.api.list() });
  protected readonly rows = computed(() => this.list.value()?.data ?? []);
  protected readonly state = supplierRfqState;
  protected cls(r: Parameters<typeof supplierRfqState>[0]) { return STATE_CLASS[supplierRfqState(r).tone]; }
}
