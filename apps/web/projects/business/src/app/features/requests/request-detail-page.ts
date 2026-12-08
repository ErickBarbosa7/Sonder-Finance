import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { LucideArrowLeft, LucideCheck, LucidePackage, LucideScale, LucideX } from '@lucide/angular';
import { NewRfqModal } from '../sourcing/new-rfq-modal';
import { DirectOrderModal } from '../orders/direct-order-modal';
import {
  AuthStore, MoneyPipe, SdButton, SdCard, SdDatePipe, SdEmptyState, SdPriorityBadge, SdSkeleton, SdStatusBadge, SdTable, SdTimeline, onLiveChange } from 'ui';
import { DecisionController } from './decision';
import { RejectModal } from './reject-modal';
import { RequestsApi } from './requests.api';

@Component({
  selector: 'app-request-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DecisionController],
  imports: [RouterLink, SdCard, SdButton, SdSkeleton, SdEmptyState, SdStatusBadge, SdPriorityBadge, SdTable, SdTimeline, MoneyPipe, SdDatePipe,
    RejectModal, NewRfqModal, DirectOrderModal, LucideArrowLeft, LucideCheck, LucideX, LucideScale, LucidePackage],
  template: `
    <a routerLink="/solicitudes" class="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
      <svg lucideArrowLeft size="16" aria-hidden="true"></svg> Solicitudes
    </a>

    @if (res.isLoading() && !res.hasValue()) {
      <sd-skeleton class="h-8 w-80" /><sd-skeleton class="mt-6 h-64 rounded-xl" />
    } @else if (res.error()) {
      <sd-card><sd-empty-state title="No encontramos esta solicitud" description="Puede que no exista o que no tengas acceso.">
        <a sdButton variant="secondary" routerLink="/solicitudes">Volver a solicitudes</a>
      </sd-empty-state></sd-card>
    } @else if (r(); as r) {
      <header class="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-sm font-semibold text-slate-500 tabular">{{ r.folio }}</span>
            <sd-status-badge [status]="r.status" />
            <sd-priority-badge [priority]="r.priority" />
          </div>
          <h1 class="mt-1 text-2xl font-semibold tracking-tight text-navy-900">{{ r.title }}</h1>
          <p class="mt-1 text-sm text-slate-500">
            Pidió {{ r.requester?.name }} · {{ r.department?.name ?? 'Sin departamento' }} · creada el {{ r.created_at | sdDate }}@if (r.created_by) { · capturada por {{ r.created_by.name }} }
          </p>
        </div>
        @if (r.status === 'approved' && !r.purchase_order_id && auth.hasAnyRole('admin', 'buyer')) {
          <div class="flex gap-2">
            <button sdButton variant="secondary" (click)="directOpen.set(true)">Compra directa</button>
            <button sdButton (click)="rfqOpen.set(true)"><svg lucideScale size="16" aria-hidden="true"></svg> Solicitar cotizaciones</button>
          </div>
          <app-new-rfq-modal [requestId]="r.id" [requestFolio]="r.folio" [requestTitle]="r.title" [(open)]="rfqOpen" />
          <app-direct-order-modal [requestId]="r.id" [requestFolio]="r.folio" [items]="r.items ?? []" [(open)]="directOpen" />
        }
        @if (r.purchase_order_id) {
          <a sdButton variant="secondary" [routerLink]="['/ordenes', r.purchase_order_id]"><svg lucidePackage size="16" aria-hidden="true"></svg> Ver orden de compra</a>
        }
        @if (r.can?.decide) {
          <div class="flex gap-2">
            <button sdButton variant="secondary" class="!text-danger-600" (click)="d.openReject(r)"><svg lucideX size="16" aria-hidden="true"></svg> Rechazar</button>
            <button sdButton class="!bg-success-600 hover:!bg-success-800" [loading]="d.busyId() === r.id" (click)="approve()">
              <svg lucideCheck size="16" aria-hidden="true"></svg> Aprobar solicitud
            </button>
          </div>
        }
      </header>

      <div class="grid gap-6 lg:grid-cols-3">
        <div class="space-y-6 lg:col-span-2">
          <sd-card title="Artículos" [padded]="false">
            <div class="overflow-x-auto pt-3">
              <table sdTable>
                <thead><tr><th scope="col">Descripción</th><th scope="col" class="text-right">Cantidad</th><th scope="col" class="text-right">P. unitario est.</th><th scope="col" class="text-right">Importe</th></tr></thead>
                <tbody>
                  @for (i of r.items ?? []; track i.id) {
                    <tr>
                      <td class="font-medium text-slate-800">{{ i.description }}</td>
                      <td class="text-right tabular">{{ +i.quantity }} {{ i.unit }}</td>
                      <td class="text-right tabular">{{ i.estimated_unit_price ? (i.estimated_unit_price | money) : '—' }}</td>
                      <td class="text-right tabular">{{ i.estimated_unit_price ? ((+i.quantity * +i.estimated_unit_price) | money) : '—' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="flex justify-end gap-6 border-t border-slate-100 px-5 py-4">
              <span class="text-sm text-slate-500">Total estimado</span>
              <span class="tabular text-lg font-semibold text-navy-900">{{ r.total_estimated | money }}</span>
            </div>
          </sd-card>

          <sd-card title="Detalles">
            <dl class="grid gap-4 text-sm sm:grid-cols-2">
              <div><dt class="text-slate-500">Fecha requerida</dt><dd class="mt-0.5 font-medium text-slate-800">{{ r.needed_by | sdDate }}</dd></div>
              <div><dt class="text-slate-500">Departamento</dt><dd class="mt-0.5 font-medium text-slate-800">{{ r.department?.name ?? '—' }}</dd></div>
              <div class="sm:col-span-2"><dt class="text-slate-500">Justificación</dt><dd class="mt-0.5 text-slate-800">{{ r.justification || 'Sin justificación.' }}</dd></div>
            </dl>
          </sd-card>
        </div>

        <sd-card title="Historial">
          <sd-timeline [entries]="r.timeline ?? []" />
        </sd-card>
      </div>
    }

    <app-reject-modal (rejected)="res.reload()" />
  `,
})
export class RequestDetailPage {
  readonly id = input.required<string>();
  /** Spec 071 · CA-9: `?cotizar=1` abre "Solicitar cotizaciones" al llegar desde una orden rechazada. */
  readonly cotizar = input<string>();
  /** Spec 074 · CA-4: `?comprar=1` abre la compra directa. */
  readonly comprar = input<string>();
  private readonly api = inject(RequestsApi);
  protected readonly d = inject(DecisionController);
  protected readonly auth = inject(AuthStore);
  protected readonly rfqOpen = signal(false);
  protected readonly directOpen = signal(false);
  protected readonly res = rxResource({ params: () => Number(this.id()), stream: ({ params }) => this.api.get(params) });
  /** Spec 039: se actualiza con avisos nuevos. */
  private readonly live = onLiveChange(['request_'], () => this.res.reload());
  protected readonly r = computed(() => this.res.value()?.data);
  private readonly _autoQuote = effect(() => {
    const r = this.r();
    if (r?.status !== 'approved' || r.purchase_order_id) return;
    if (this.cotizar()) untracked(() => this.rfqOpen.set(true));
    else if (this.comprar()) untracked(() => this.directOpen.set(true));
  });

  protected async approve() {
    const r = this.r();
    if (r && (await this.d.approve(r, false))) this.res.reload();
  }
}
