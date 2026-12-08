import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { LucideCircleCheck } from '@lucide/angular';
import { MoneyPipe, SdButton, SdCard, SdEmptyState, SdPageHeader, SdSkeleton, SdHelp, onLiveChange } from 'ui';
import { ApprovalCard } from './approval-card';
import { DecisionController } from './decision';
import { RejectModal } from './reject-modal';
import { PurchaseRequest, RequestsApi } from './requests.api';

@Component({
  selector: 'app-approvals-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DecisionController],
  imports: [SdHelp, SdPageHeader, SdCard, SdSkeleton, SdEmptyState, SdButton, ApprovalCard, RejectModal, MoneyPipe, LucideCircleCheck],
  template: `
    <sd-page-header title="Aprobaciones" description="Solicitudes de compra que esperan tu decisión, de la más antigua a la más reciente."><sd-help topic="approvals" /></sd-page-header>

    @if (list.isLoading() && !list.hasValue()) {
      <div class="space-y-4">@for (i of [1,2]; track i) { <sd-skeleton class="h-40 rounded-xl" /> }</div>
    } @else if (list.error()) {
      <sd-card><sd-empty-state title="No pudimos cargar las solicitudes" description="Revisa tu conexión.">
        <button sdButton variant="secondary" (click)="list.reload()">Reintentar</button>
      </sd-empty-state></sd-card>
    } @else if (pending().length === 0) {
      <sd-card><sd-empty-state title="Todo al día" description="No hay solicitudes pendientes de aprobar.">
        <svg emptyIcon lucideCircleCheck size="22"></svg>
      </sd-empty-state></sd-card>
    } @else {
      <div class="mb-6 grid gap-4 sm:grid-cols-2">
        <div class="rounded-[var(--radius-card)] border border-slate-200 bg-white p-5">
          <p class="text-sm font-medium text-slate-500">Por decidir</p>
          <p class="tabular mt-1 text-3xl font-semibold text-navy-900">{{ pending().length }}</p>
        </div>
        <div class="rounded-[var(--radius-card)] border border-slate-200 bg-white p-5">
          <p class="text-sm font-medium text-slate-500">Valor pendiente (estimado)</p>
          <p class="tabular mt-1 text-3xl font-semibold text-navy-900">{{ pendingAmount() | money }}</p>
        </div>
      </div>
      <div class="space-y-4">
        @for (r of pending(); track r.id) { <app-approval-card [request]="r" [offerNext]="!goesStraightToQuote()" (decided)="onApproved($event)" /> }
      </div>
    }

    <app-reject-modal (rejected)="list.reload()" />
  `,
})
export class ApprovalsPage {
  private readonly api = inject(RequestsApi);
  protected readonly list = rxResource({ stream: () => this.api.list({ status: 'pending', per_page: 100 }) });
  /** Spec 039: se actualiza con avisos nuevos. */
  private readonly live = onLiveChange(['request_'], () => this.list.reload());
  protected readonly pending = computed(() =>
    (this.list.value()?.data ?? []).filter((r) => r.can?.decide).sort((a, b) => a.id - b.id),
  );
  protected readonly pendingAmount = computed(() => this.pending().reduce((s, r) => s + Number(r.total_estimated), 0));
  private readonly d = inject(DecisionController);
  private readonly router = inject(Router);

  /** Spec 073 · CA-4: con una sola pendiente, quien compra va directo a cotizar; el aviso no repite el botón. */
  protected readonly goesStraightToQuote = computed(() => this.pending().length === 1 && this.d.canBuy());

  /** Spec 073 · CA-4: si era la última pendiente y puedes comprar, vas directo a pedir cotizaciones. */
  protected onApproved(r: PurchaseRequest) {
    const wasLast = this.pending().length === 1 && this.pending()[0]?.id === r.id;
    if (wasLast && this.d.canBuy()) {
      void this.router.navigate(['/solicitudes', r.id], { queryParams: { cotizar: 1 } });
      return;
    }
    this.list.reload();
  }
}
