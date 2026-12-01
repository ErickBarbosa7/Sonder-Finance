import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { LucideArrowLeft, LucideDownload } from '@lucide/angular';
import {
  MoneyPipe, SdButton, SdCard, SdDatePipe, SdEmptyState, SdModal, SdSkeleton, SdStatusBadge, SdTable, SdTimeline, ToastService, toApiError,
} from 'ui';
import { NEXT_ACTION, SupplierOrdersApi } from './orders.api';

@Component({
  selector: 'app-order-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SdCard, SdButton, SdSkeleton, SdEmptyState, SdStatusBadge, SdTable, SdTimeline, SdModal, MoneyPipe, SdDatePipe,
    LucideArrowLeft, LucideDownload],
  template: `
    <a routerLink="/ordenes" class="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
      <svg lucideArrowLeft size="16" aria-hidden="true"></svg> Órdenes de compra
    </a>

    @if (res.isLoading() && !res.hasValue()) {
      <sd-skeleton class="h-8 w-80" /><sd-skeleton class="mt-6 h-64 rounded-xl" />
    } @else if (res.error()) {
      <sd-card><sd-empty-state title="No encontramos esta orden" description="Puede que no sea para tu empresa.">
        <a sdButton variant="secondary" routerLink="/ordenes">Volver</a>
      </sd-empty-state></sd-card>
    } @else if (o(); as o) {
      <header class="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div class="flex items-center gap-2">
            <span class="text-sm font-semibold text-slate-500">{{ o.company?.name }} · {{ o.folio }}</span>
            <sd-status-badge [status]="o.status" />
          </div>
          <h1 class="mt-1 text-2xl font-semibold tracking-tight text-navy-900">{{ o.purchase_request?.title }}</h1>
          <p class="mt-1 text-sm text-slate-500">Se necesita el {{ o.purchase_request?.needed_by | sdDate }} · {{ o.payment_terms }}@if (o.delivery_days !== null) { · entrega en {{ o.delivery_days }} días }</p>
        </div>
        <div class="flex gap-2">
          <button sdButton variant="secondary" [loading]="downloading()" (click)="download()"><svg lucideDownload size="16" aria-hidden="true"></svg> PDF</button>
          @if (next(); as n) { <button sdButton (click)="confirmOpen.set(true)">{{ n.label }}</button> }
        </div>
      </header>

      <div class="grid gap-6 lg:grid-cols-3">
        <sd-card class="lg:col-span-2" title="Artículos" [padded]="false">
          <div class="overflow-x-auto pt-3">
            <table sdTable>
              <thead><tr><th scope="col">Artículo</th><th scope="col" class="text-right">Cantidad</th><th scope="col" class="text-right">P. unitario</th><th scope="col" class="text-right">Importe</th></tr></thead>
              <tbody>
                @for (i of o.items; track i.id) {
                  <tr>
                    <td class="font-medium text-slate-800">{{ i.description }}</td>
                    <td class="text-right tabular">{{ +i.quantity }} {{ i.unit }}</td>
                    <td class="text-right tabular">{{ i.unit_price | money }}</td>
                    <td class="text-right font-medium tabular">{{ i.amount | money }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <dl class="space-y-1.5 border-t border-slate-200 px-5 py-4 text-sm">
            <div class="flex justify-between"><dt class="text-slate-500">Subtotal</dt><dd class="tabular">{{ o.subtotal | money }}</dd></div>
            <div class="flex justify-between"><dt class="text-slate-500">IVA {{ +o.tax_rate }}%</dt><dd class="tabular">{{ o.tax | money }}</dd></div>
            <div class="flex justify-between text-base font-semibold text-navy-900"><dt>Total</dt><dd class="tabular">{{ o.total | money }}</dd></div>
          </dl>
        </sd-card>
        @if (o.timeline?.length) { <sd-card title="Historial"><sd-timeline [entries]="o.timeline!" /></sd-card> }
      </div>

      @if (next(); as n) {
        <sd-modal [title]="n.label + '?'" [description]="'Se avisará a ' + o.company?.name + ' del cambio en ' + o.folio + '.'" [(open)]="confirmOpen">
          <ng-container modalActions>
            <button sdButton variant="secondary" type="button" (click)="confirmOpen.set(false)">Cancelar</button>
            <button sdButton type="button" [loading]="busy()" (click)="advance()">Confirmar</button>
          </ng-container>
        </sd-modal>
      }
    }
  `,
})
export class OrderPage {
  readonly id = input.required<string>();
  private readonly api = inject(SupplierOrdersApi);
  private readonly toast = inject(ToastService);

  protected readonly res = rxResource({ params: () => Number(this.id()), stream: ({ params }) => this.api.get(params) });
  protected readonly o = computed(() => this.res.value()?.data);
  protected readonly next = computed(() => {
    const s = this.o()?.next_supplier_status;
    return s ? { status: s, ...NEXT_ACTION[s]! } : null;
  });
  protected readonly confirmOpen = signal(false);
  protected readonly busy = signal(false);
  protected readonly downloading = signal(false);

  protected async advance() {
    const o = this.o();
    const n = this.next();
    if (!o || !n) return;
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.advance(o.id, n.status));
      this.confirmOpen.set(false);
      this.toast.success(n.done);
      this.res.reload();
    } catch (e) {
      this.toast.error(toApiError(e).message);
    } finally {
      this.busy.set(false);
    }
  }

  protected async download() {
    const o = this.o();
    if (!o) return;
    this.downloading.set(true);
    try {
      await this.api.downloadPdf(o.id, o.folio);
    } catch {
      this.toast.error('No pudimos descargar el PDF. Intenta de nuevo.');
    } finally {
      this.downloading.set(false);
    }
  }
}
