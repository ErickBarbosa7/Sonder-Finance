import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideCheck, LucideX, LucideCalendar, LucideClock } from '@lucide/angular';
import { MoneyPipe, SdButton, SdDatePipe, SdPriorityBadge, daysSince } from 'ui';
import { DecisionController } from './decision';
import { PurchaseRequest } from './requests.api';

/** Tarjeta accionable de aprobación (referencia A de design/design.md). */
@Component({
  selector: 'app-approval-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SdButton, SdPriorityBadge, MoneyPipe, SdDatePipe, LucideCheck, LucideX, LucideCalendar, LucideClock],
  host: { class: 'block rounded-[var(--radius-card)] border border-slate-200 bg-white p-5 transition-shadow hover:shadow-sm' },
  template: `
    @let r = request();
    <div class="flex flex-wrap items-start gap-4">
      <span class="grid size-10 shrink-0 place-items-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600" aria-hidden="true">{{ initials() }}</span>
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <a [routerLink]="['/solicitudes', r.id]" class="text-base font-semibold text-navy-900 hover:text-primary-700">{{ r.title }}</a>
          @if (r.priority !== 'normal') { <sd-priority-badge [priority]="r.priority" /> }
        </div>
        <p class="mt-0.5 text-sm text-slate-500">{{ r.requester?.name }} · {{ r.department?.name ?? 'Sin departamento' }} · {{ r.created_at | sdDate }}</p>
        @if (r.justification) { <p class="mt-2 line-clamp-2 text-sm text-slate-700">{{ r.justification }}</p> }
        <p class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
          <span class="inline-flex items-center gap-1"><svg lucideCalendar size="13" aria-hidden="true"></svg> La necesita el {{ r.needed_by | sdDate }}</span>
          <span>{{ r.items_count }} {{ r.items_count === 1 ? 'artículo' : 'artículos' }}</span>
        </p>
      </div>
      <div class="text-right">
        <p class="tabular text-2xl font-semibold tracking-tight text-navy-900">{{ r.total_estimated | money }}</p>
        <p class="text-xs font-medium text-slate-500">{{ r.folio }} · estimado</p>
        <p class="mt-1 inline-flex items-center gap-1 text-xs" [class]="waiting() >= 2 ? 'text-orange-600' : 'text-slate-500'">
          <svg lucideClock size="12" aria-hidden="true"></svg> Esperando: {{ waiting() === 0 ? 'hoy' : waiting() + (waiting() === 1 ? ' día' : ' días') }}
        </p>
      </div>
    </div>

    @if (r.can?.decide) {
      <div class="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        <button sdButton size="sm" class="!bg-success-600 hover:!bg-success-800" [loading]="d.busyId() === r.id" (click)="approve()">
          <svg lucideCheck size="16" aria-hidden="true"></svg> Aprobar
        </button>
        <button sdButton size="sm" variant="secondary" class="!text-danger-600 !ring-danger-600/40 hover:!bg-danger-50" (click)="d.openReject(r)">
          <svg lucideX size="16" aria-hidden="true"></svg> Rechazar
        </button>
        <a sdButton size="sm" variant="ghost" [routerLink]="['/solicitudes', r.id]">Ver detalle</a>
      </div>
    }
  `,
})
export class ApprovalCard {
  readonly request = input.required<PurchaseRequest>();
  /** Spec 073: el aviso ofrece "Pedir cotizaciones" salvo que la página ya lleve ahí. */
  readonly offerNext = input(true);
  readonly decided = output<PurchaseRequest>();
  protected readonly d = inject(DecisionController);
  protected readonly waiting = computed(() => daysSince(this.request().created_at));
  protected readonly initials = computed(() =>
    (this.request().requester?.name ?? '?').split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase(),
  );

  protected async approve() {
    const r = await this.d.approve(this.request(), this.offerNext());
    if (r) this.decided.emit(r);
  }
}
