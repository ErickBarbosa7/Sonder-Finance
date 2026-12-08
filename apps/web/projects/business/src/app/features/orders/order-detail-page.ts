import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { LucideArrowLeft, LucideDownload, LucidePackageCheck, LucidePencil, LucideRotateCcw, LucideTrash2 } from '@lucide/angular';
import { MoneyPipe, SdButton, SdCard, SdDatePipe, SdEmptyState, SdField, SdInput, SdModal, SdSkeleton, SdStatusBadge, SdTable, SdTimeline, ToastService, toApiError, SdCharCount, onLiveChange, AuthStore, quantityStep, unitQuantityError } from 'ui';
import { DirectOrderItem, DirectOrderModal } from './direct-order-modal';
import { SourcingApi } from '../sourcing/sourcing.api';
import { OrdersApi, RECEIPT_LABEL, WAITING_FOR_DELIVERY, receivedPct } from './orders.api';

const STEPS = [
  { status: 'issued', label: 'Emitida' }, { status: 'accepted', label: 'Aceptada' }, { status: 'in_progress', label: 'En proceso' },
  { status: 'delivered', label: 'Entregada' }, { status: 'closed', label: 'Cerrada' },
];

@Component({
  selector: 'app-order-detail-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideRotateCcw, SdCharCount, FormsModule, RouterLink, SdCard, SdButton, SdSkeleton, SdEmptyState, SdStatusBadge, SdTable, SdTimeline, SdModal, SdField, SdInput,
    MoneyPipe, SdDatePipe, LucideArrowLeft, LucideDownload, LucidePackageCheck, LucidePencil, LucideTrash2, DirectOrderModal],
  template: `
    <a routerLink="/ordenes" class="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
      <svg lucideArrowLeft size="16" aria-hidden="true"></svg> Órdenes de compra
    </a>

    @if (res.isLoading() && !res.hasValue()) {
      <sd-skeleton class="h-8 w-80" /><sd-skeleton class="mt-6 h-64 rounded-xl" />
    } @else if (res.error()) {
      <sd-card><sd-empty-state title="No encontramos esta orden" description="Puede que no exista o que no tengas acceso.">
        <a sdButton variant="secondary" routerLink="/ordenes">Volver a órdenes</a>
      </sd-empty-state></sd-card>
    } @else if (o(); as o) {
      <header class="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-sm font-semibold text-slate-500 tabular">{{ o.folio ?? 'Sin folio' }}</span>
            <sd-status-badge kind="order" [status]="o.status" />
            @if (!o.quotation_id) { <span class="text-xs font-medium text-slate-500">Compra directa</span> }
          </div>
          <h1 class="mt-1 text-2xl font-semibold tracking-tight text-navy-900">{{ o.supplier?.name ?? 'Sin proveedor' }}</h1>
          <p class="mt-1 text-sm text-slate-500">
            <a [routerLink]="['/solicitudes', o.purchase_request?.id]" class="font-medium text-primary-600 hover:underline">{{ o.purchase_request?.folio }}</a>
            · {{ o.purchase_request?.title }} · {{ o.status === 'draft' ? 'creada' : 'emitida' }} por {{ o.creator?.name }} el {{ o.created_at | sdDate }}
          </p>
        </div>
        <div class="flex gap-2">
          @if (o.status === 'draft') {
            <button sdButton variant="secondary" class="!text-danger-600" (click)="deleteOpen.set(true)"><svg lucideTrash2 size="16" aria-hidden="true"></svg> Eliminar borrador</button>
            <button sdButton (click)="editOpen.set(true)"><svg lucidePencil size="16" aria-hidden="true"></svg> Editar y emitir</button>
          } @else {
            <button sdButton variant="secondary" [loading]="downloading()" (click)="download()"><svg lucideDownload size="16" aria-hidden="true"></svg> Descargar PDF</button>
          }
          @if (o.status === 'closed') {
            <button sdButton variant="secondary" (click)="openReopen()"><svg lucideRotateCcw size="16" aria-hidden="true"></svg> Reabrir orden</button>
          } @else if (o.status !== 'draft' && o.status !== 'declined') {
            @if (pendingItems().length && o.status === 'delivered') {
              <button sdButton (click)="openReceive()"><svg lucidePackageCheck size="16" aria-hidden="true"></svg> Registrar recepción</button>
            } @else if (pendingItems().length) {
              <button sdButton [disabled]="true" [title]="waitingForDelivery"><svg lucidePackageCheck size="16" aria-hidden="true"></svg> Registrar recepción</button>
            } @else {
              <button sdButton variant="secondary" (click)="openReopen()"><svg lucideRotateCcw size="16" aria-hidden="true"></svg> Corregir recepción</button>
            }
          }
        </div>
      </header>

      @if (o.replaces_order; as prev) {
        <p class="mb-4 text-sm text-slate-500">Reemplaza a <a [routerLink]="['/ordenes', prev.id]" class="font-medium text-primary-600 hover:underline">{{ prev.folio }}</a>, que el proveedor no pudo surtir.</p>
      }

      @if (o.status !== 'draft' && o.status !== 'closed' && o.status !== 'delivered' && o.status !== 'declined' && pendingItems().length) {
        <p class="mb-6 rounded-lg bg-slate-100 px-4 py-3 text-sm text-slate-700" role="status">{{ waitingForDelivery }}</p>
      }

      @if (o.status === 'draft') {
        <p class="mb-6 rounded-lg bg-slate-100 px-4 py-3 text-sm text-slate-700" role="status">
          Este borrador aún no existe para el proveedor. Elige un proveedor y emítelo cuando estés listo; el folio se asigna al emitir.
        </p>
      } @else if (o.status === 'declined') {
        <!-- Spec 071 · CA-6 -->
        <section class="mb-6 rounded-[var(--radius-card)] border border-danger-600/30 bg-danger-50 p-5" aria-labelledby="declined-title">
          <h2 id="declined-title" class="text-base font-semibold text-danger-800">{{ o.supplier?.name }} no puede surtir esta orden</h2>
          @if (o.decline; as d) {
            <p class="mt-1 text-sm text-danger-800">Motivo: <strong>{{ d.reason === 'other' ? d.note : d.reason_label }}</strong>@if (d.reason !== 'other' && d.note) { · “{{ d.note }}” }</p>
          }
          @if (canBuy()) {
            <p class="mt-3 text-sm text-slate-700">La solicitud {{ o.purchase_request?.folio }} sigue abierta. ¿Cómo quieres continuar?</p>
            <div class="mt-3 flex flex-wrap gap-2">
              @if (o.rfq_id) {
                <a sdButton [routerLink]="['/cotizaciones', o.rfq_id]">Elegir otra cotización</a>
                <button sdButton variant="secondary" [loading]="busy()" (click)="requote(o.rfq_id)">Volver a cotizar</button>
              } @else {
                <a sdButton [routerLink]="['/solicitudes', o.purchase_request?.id]" [queryParams]="{ cotizar: 1 }">Volver a cotizar</a>
                <a sdButton variant="secondary" [routerLink]="['/solicitudes', o.purchase_request?.id]">Nueva compra directa</a>
              }
            </div>
          }
        </section>
      } @else {
      <!-- Progreso de estado -->
      <ol class="mb-6 grid grid-cols-5 gap-2" aria-label="Avance de la orden">
        @for (s of steps; track s.status; let i = $index) {
          <li class="text-center">
            <div class="h-1.5 rounded-full" [class]="i <= stepIndex() ? 'bg-primary-600' : 'bg-slate-200'"></div>
            <p class="mt-1.5 text-xs" [class]="i === stepIndex() ? 'font-semibold text-navy-900' : 'text-slate-500'">{{ s.label }}</p>
          </li>
        }
      </ol>
      }

      <div class="grid gap-6 lg:grid-cols-3">
        <div class="space-y-6 lg:col-span-2">
          <sd-card title="Artículos" [subtitle]="'Recibido ' + pct() + '% de lo ordenado'" [padded]="false">
            <div class="overflow-x-auto pt-3">
              <table sdTable>
                <thead><tr><th scope="col">Artículo</th><th scope="col" class="text-right">Ordenado</th><th scope="col" class="text-right">Recibido</th><th scope="col" class="text-right">P. unitario</th><th scope="col" class="text-right">Importe</th></tr></thead>
                <tbody>
                  @for (i of o.items; track i.id) {
                    <tr>
                      <td class="font-medium text-slate-800">{{ i.description }}</td>
                      <td class="text-right tabular">{{ +i.quantity }} {{ i.unit }}</td>
                      <td class="text-right tabular" [class]="+i.pending_quantity > 0 ? 'text-warning-800' : 'text-success-800'">
                        {{ +i.received_quantity }}@if (+i.pending_quantity > 0) { <span class="text-xs"> (faltan {{ +i.pending_quantity }})</span> }
                      </td>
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

          @if (o.receipts?.length) {
            <sd-card title="Recepciones">
              <ul class="divide-y divide-slate-100">
                @for (r of o.receipts; track r.id) {
                  <li class="py-3 first:pt-0 last:pb-0">
                    <div class="flex items-center justify-between gap-2">
                      <p class="text-sm font-medium text-navy-900">{{ receiptLabel[r.status] }}</p>
                      <p class="text-xs text-slate-500">{{ r.by }} · {{ r.at | sdDate: true }}</p>
                    </div>
                    <p class="mt-1 text-sm text-slate-600">
                      @for (ri of r.items; track ri.purchase_order_item_id; let last = $last) {
                        {{ +ri.quantity }} {{ itemName(ri.purchase_order_item_id) }}{{ last ? '' : ', ' }}
                      }
                    </p>
                    @if (r.notes) { <p class="mt-1 text-sm text-slate-500">“{{ r.notes }}”</p> }
                  </li>
                }
              </ul>
            </sd-card>
          }
        </div>

        <div class="space-y-6">
          <sd-card title="Condiciones">
            <dl class="space-y-2 text-sm">
              <div><dt class="text-slate-500">Pago</dt><dd class="font-medium text-slate-800">{{ o.payment_terms }}</dd></div>
              @if (o.delivery_days !== null) { <div><dt class="text-slate-500">Entrega</dt><dd class="font-medium text-slate-800">{{ o.delivery_days }} días</dd></div> }
              <div><dt class="text-slate-500">Se necesita el</dt><dd class="font-medium text-slate-800">{{ o.purchase_request?.needed_by | sdDate }}</dd></div>
              @if (o.notes) { <div><dt class="text-slate-500">Notas</dt><dd class="text-slate-800">{{ o.notes }}</dd></div> }
            </dl>
          </sd-card>
          @if (o.timeline?.length) { <sd-card title="Historial"><sd-timeline kind="order" [entries]="o.timeline!" /></sd-card> }
        </div>
      </div>

      @if (o.status === 'draft') {
        <app-direct-order-modal [requestId]="o.purchase_request?.id ?? 0" [requestFolio]="o.purchase_request?.folio ?? ''" [items]="draftItems()" [draft]="o" [(open)]="editOpen" (saved)="res.reload()" />
        <sd-modal title="¿Eliminar este borrador?" description="Se borra la orden y la solicitud queda libre para otra compra." [(open)]="deleteOpen">
          <ng-container modalActions>
            <button sdButton variant="secondary" type="button" (click)="deleteOpen.set(false)">Cancelar</button>
            <button sdButton variant="danger" type="button" [loading]="busy()" (click)="removeDraft()">Eliminar</button>
          </ng-container>
        </sd-modal>
      }

      <sd-modal title="Registrar recepción" [description]="'Escribe lo que llegó de ' + o.supplier?.name + '. Si falta algo, la orden sigue abierta.'" [(open)]="receiveOpen">
        <div class="space-y-3">
          @for (i of pendingItems(); track i.id) {
            <sd-field [label]="i.description" [for]="'q' + i.id" [hint]="'Faltan ' + (+i.pending_quantity) + ' ' + i.unit" [error]="errors()['items.' + $index + '.quantity']">
              <div class="flex gap-2">
                <input sdInput [id]="'q' + i.id" type="number" min="0" [max]="+i.pending_quantity" [step]="step(i.unit)" class="tabular"
                  [ngModel]="qty()[i.id]" (ngModelChange)="setQty(i.id, $event)" />
                <button sdButton variant="ghost" type="button" (click)="setQty(i.id, +i.pending_quantity)">Todo</button>
              </div>
            </sd-field>
          }
          <sd-field label="Notas" for="rnotes" hint="Opcional. Ej. faltaron 5 sacos, llegan el lunes.">
            <textarea sdInput id="rnotes" rows="2" maxlength="1000" [(ngModel)]="notes"></textarea>
            <sd-char-count [value]="notes" [max]="1000" />
          </sd-field>
          @if (formError()) { <p class="text-sm text-danger-600" role="alert">{{ formError() }}</p> }
        </div>
        <ng-container modalActions>
          <button sdButton variant="secondary" type="button" (click)="receiveOpen.set(false)">Cancelar</button>
          <button sdButton type="button" [loading]="busy()" (click)="receive()">Registrar</button>
        </ng-container>
      </sd-modal>

      <sd-modal [title]="o.status === 'closed' ? 'Reabrir orden' : 'Corregir recepción'" size="lg"
        [description]="(o.status === 'closed' ? 'La orden ' + o.folio + ' volverá al estado anterior' : 'La orden ' + o.folio + ' seguirá abierta') + ' y avisaremos al proveedor. Las recepciones anteriores no se borran.'" [(open)]="reopenOpen">
        <div class="space-y-3">
          @if (reopenItems().length) {
            <p class="text-sm text-slate-600">
              @if (pendingItems().length) { Opcional. Indica si algo de lo recibido no llegó o llegó mal. }
              @else { Indica cuánto de lo recibido no llegó o llegó mal. Quedará pendiente por recibir. }
            </p>
          }
          @for (i of reopenItems(); track i.id) {
            <sd-field [label]="i.description" [for]="'b' + i.id" [hint]="'Recibido ' + (+i.received_quantity) + ' de ' + (+i.quantity) + ' ' + i.unit" [error]="errors()['items.' + $index + '.quantity']">
              <div class="flex gap-2">
                <input sdInput [id]="'b' + i.id" type="number" min="0" [max]="+i.received_quantity" [step]="step(i.unit)" class="tabular"
                  [ngModel]="back()[i.id]" (ngModelChange)="setBack(i.id, $event)" />
                <button sdButton variant="ghost" type="button" (click)="setBack(i.id, +i.received_quantity)">Todo</button>
              </div>
            </sd-field>
          }
          @if (errors()['items']) { <p class="text-sm text-danger-600" role="alert">{{ errors()['items'] }}</p> }
        <sd-field label="Motivo" for="reopen-reason" [required]="true" [error]="reopenError()" hint="Queda en el historial de la orden.">
          <textarea sdInput id="reopen-reason" rows="3" maxlength="300" [(ngModel)]="reason"></textarea>
          <sd-char-count [value]="reason" [max]="300" />
        </sd-field>
        </div>
        <ng-container modalActions>
          <button sdButton variant="secondary" type="button" (click)="reopenOpen.set(false)">Cancelar</button>
          <button sdButton type="button" [loading]="busy()" (click)="reopen()">{{ o.status === 'closed' ? 'Reabrir' : 'Corregir' }}</button>
        </ng-container>
      </sd-modal>
    }
  `,
})
export class OrderDetailPage {
  readonly id = input.required<string>();
  private readonly api = inject(OrdersApi);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly sourcing = inject(SourcingApi);
  private readonly auth = inject(AuthStore);
  protected readonly canBuy = computed(() => this.auth.hasAnyRole('admin', 'buyer'));

  protected readonly steps = STEPS;
  protected readonly res = rxResource({ params: () => Number(this.id()), stream: ({ params }) => this.api.get(params) });
  /** Spec 039: se actualiza con avisos nuevos. */
  private readonly live = onLiveChange(['order_'], () => this.res.reload());
  protected readonly o = computed(() => this.res.value()?.data);
  protected readonly stepIndex = computed(() => STEPS.findIndex((s) => s.status === this.o()?.status));
  protected readonly pct = computed(() => receivedPct(this.o()?.items ?? []));
  protected readonly receiptLabel = RECEIPT_LABEL;
  /** Spec 059 · CA-3. */
  protected readonly waitingForDelivery = WAITING_FOR_DELIVERY;
  /** Spec 058: artículos con algo recibido; de ahí se devuelve lo que no llegó. */
  protected readonly reopenItems = computed(() => (this.o()?.items ?? []).filter((i) => +i.received_quantity > 0));
  protected readonly back = signal<Record<number, number>>({});
  protected readonly pendingItems = computed(() => (this.o()?.items ?? []).filter((i) => +i.pending_quantity > 0));

  protected readonly editOpen = signal(false);
  protected readonly deleteOpen = signal(false);
  /** Spec 046: los artículos del borrador, con el formato de la compra directa. */
  protected readonly draftItems = computed<DirectOrderItem[]>(() => (this.o()?.items ?? []).filter((i) => i.purchase_request_item_id !== null)
    .map((i) => ({ id: i.purchase_request_item_id!, description: i.description, quantity: i.quantity, unit: i.unit, estimated_unit_price: null })));
  protected readonly receiveOpen = signal(false);
  protected readonly qty = signal<Record<number, number>>({});
  protected readonly busy = signal(false);
  protected readonly downloading = signal(false);
  protected readonly errors = signal<Record<string, string>>({});
  protected readonly formError = signal<string | null>(null);
  protected notes = '';
  protected readonly reopenOpen = signal(false);
  protected readonly reopenError = signal<string | null>(null);
  protected reason = '';

  protected openReopen() {
    this.reason = '';
    this.back.set({});
    this.errors.set({});
    this.reopenError.set(null);
    this.reopenOpen.set(true);
  }

  protected setBack(id: number, v: number | null) { this.back.update((q) => ({ ...q, [id]: Number(v) || 0 })); }

  protected async reopen() {
    const o = this.o();
    if (!o) return;
    if (this.reason.trim().length < 3) {
      this.reopenError.set('Escribe el motivo para reabrir la orden.');
      return;
    }
    const items = this.reopenItems().map((i) => ({ purchase_order_item_id: i.id, quantity: this.back()[i.id] ?? 0 }));
    if (!this.pendingItems().length && !items.some((i) => i.quantity > 0)) {
      this.errors.set({ items: 'Indica qué cantidad no llegó para poder continuar.' });
      return;
    }
    const unitErrors = this.unitErrors(this.reopenItems(), items);
    if (Object.keys(unitErrors).length) { this.errors.set(unitErrors); return; }
    this.errors.set({});
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.reopen(o.id, this.reason.trim(), items));
      this.reopenOpen.set(false);
      this.toast.success(o.status === 'closed' ? `${o.folio} reabierta.` : `Recepción de ${o.folio} corregida.`);
      this.res.reload();
    } catch (e) {
      const err = toApiError(e);
      this.errors.set(err.fields);
      this.reopenError.set(err.fields['reason'] ?? (Object.keys(err.fields).length ? null : err.message));
    } finally {
      this.busy.set(false);
    }
  }

  protected step(unit: string) { return quantityStep(unit); }

  /** Spec 076: piezas, cajas y demás unidades que se cuentan no aceptan fracciones. */
  private unitErrors(source: { unit: string; description: string }[], lines: { quantity: number }[]): Record<string, string> {
    const out: Record<string, string> = {};
    lines.forEach((l, k) => { const e = unitQuantityError(source[k]!.unit, l.quantity, source[k]!.description); if (e) out[`items.${k}.quantity`] = e; });
    return out;
  }

  protected itemName(id: number) { return this.o()?.items?.find((i) => i.id === id)?.description ?? ''; }
  protected setQty(id: number, v: number | null) { this.qty.update((q) => ({ ...q, [id]: Number(v) || 0 })); }

  protected openReceive() {
    this.qty.set({});
    this.notes = '';
    this.errors.set({});
    this.formError.set(null);
    this.receiveOpen.set(true);
  }

  protected async receive() {
    const o = this.o();
    if (!o) return;
    const items = this.pendingItems().map((i) => ({ purchase_order_item_id: i.id, quantity: this.qty()[i.id] ?? 0 }));
    if (!items.some((i) => i.quantity > 0)) {
      this.formError.set('Escribe al menos una cantidad recibida.');
      return;
    }
    const unitErrors = this.unitErrors(this.pendingItems(), items);
    if (Object.keys(unitErrors).length) { this.errors.set(unitErrors); return; }
    this.busy.set(true);
    try {
      const res = await firstValueFrom(this.api.receive(o.id, items, this.notes.trim() || undefined));
      this.receiveOpen.set(false);
      if (res.data.status === 'closed') {
        // Spec 055 · CA-4: la última recepción cierra la orden; se muestra en Recepciones › Recibidas.
        this.toast.success(`Todo recibido. ${o.folio} cerrada.`);
        await this.router.navigate(['/recepciones'], { queryParams: { vista: 'recibidas' } });
        return;
      }
      this.toast.success('Recepción parcial registrada.');
      this.res.reload();
    } catch (e) {
      const err = toApiError(e);
      this.errors.set(err.fields);
      this.formError.set(Object.keys(err.fields).length ? 'Revisa las cantidades marcadas.' : err.message);
    } finally {
      this.busy.set(false);
    }
  }

  protected async removeDraft() {
    const o = this.o();
    if (!o) return;
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.deleteDraft(o.id));
      this.deleteOpen.set(false);
      this.toast.success('Borrador eliminado.');
      await this.router.navigate(['/ordenes']);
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

  /** Spec 071 · CA-9: cierra la RFQ actual y abre una nueva para la misma solicitud. */
  protected async requote(rfqId: number) {
    const o = this.o();
    if (!o?.purchase_request) return;
    this.busy.set(true);
    try {
      await firstValueFrom(this.sourcing.cancel(rfqId, `${o.folio}: el proveedor no pudo surtir; se vuelve a cotizar.`));
      await this.router.navigate(['/solicitudes', o.purchase_request.id], { queryParams: { cotizar: 1 } });
    } catch (e) {
      this.toast.error(toApiError(e).message);
    } finally {
      this.busy.set(false);
    }
  }
}
