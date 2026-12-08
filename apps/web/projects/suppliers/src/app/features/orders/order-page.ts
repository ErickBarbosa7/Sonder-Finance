import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { LucideDownload } from '@lucide/angular';
import {
  MoneyPipe, SdButton, SdCard, SdDatePipe, SdDetailFrame, SdEmptyState, SdField, SdInput, SdModal, SdSkeleton, SdStatusBadge, SdTable, SdTimeline, ToastService, toApiError, onLiveChange } from 'ui';
import { DECLINE_REASONS, DeclineReason, NEXT_ACTION, NOTE_LIMIT, RECEIPT_LABEL, SupplierOrdersApi, missingQuantity } from './orders.api';

@Component({
  selector: 'app-order-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, SdField, SdInput, SdCard, SdButton, SdDetailFrame, SdSkeleton, SdEmptyState, SdStatusBadge, SdTable, SdTimeline, SdModal, MoneyPipe, SdDatePipe,
    LucideDownload],
  template: `
    <sd-detail-frame backLabel="Órdenes de compra" backPath="/ordenes" [aside]="true">
      <ng-container detailHeading>
        @if (res.isLoading() && !res.hasValue()) {
          <sd-skeleton class="h-7 w-72" />
        } @else if (o(); as o) {
          <div class="flex items-center gap-2">
            <span class="text-sm font-semibold text-slate-500">{{ o.company?.name }} · {{ o.folio }}</span>
            <sd-status-badge kind="order" [status]="o.status" />
          </div>
          <h1 class="mt-1 text-2xl font-semibold tracking-tight text-navy-900">{{ o.purchase_request?.title }}</h1>
          <p class="mt-1 text-sm text-slate-500">Se necesita el {{ o.purchase_request?.needed_by | sdDate }} · {{ o.payment_terms }}@if (o.delivery_days !== null) { · entrega en {{ o.delivery_days }} {{ o.delivery_days === 1 ? 'día' : 'días' }} }</p>
        }
      </ng-container>
      <ng-container detailActions>
        @if (o(); as o) {
          <button sdButton variant="secondary" [loading]="downloading()" (click)="download()"><svg lucideDownload size="16" aria-hidden="true"></svg> PDF</button>
          @if (o.status === 'issued') { <button sdButton variant="secondary" (click)="openDecline()">No puedo surtir esta orden</button> }
          @if (next(); as n) { <button sdButton (click)="confirmOpen.set(true)">{{ n.label }}</button> }
        }
      </ng-container>
      <ng-container detailAside>
        @if (o()?.timeline?.length) { <sd-card title="Historial"><sd-timeline kind="order" [entries]="o()!.timeline!" /></sd-card> }
      </ng-container>

      @if (res.isLoading() && !res.hasValue()) {
        <sd-skeleton class="h-64 rounded-xl" />
      } @else if (res.error()) {
        <sd-card><sd-empty-state title="No encontramos esta orden" description="Puede que no sea para tu empresa.">
          <a sdButton variant="secondary" routerLink="/ordenes">Volver</a>
        </sd-empty-state></sd-card>
      } @else if (o(); as o) {
        @if (o.status === 'declined' && o.decline; as d) {
          <p class="mb-6 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm text-danger-800" role="status">
            Rechazaste esta orden: <strong>{{ d.reason === 'other' ? d.note : d.reason_label }}</strong>@if (d.reason !== 'other' && d.note) { · {{ d.note }} }. {{ o.company?.name }} ya fue avisada.
          </p>
        }
        <sd-card title="Artículos" [padded]="false">
          <div class="overflow-x-auto pt-3">
            <table sdTable>
              <thead><tr><th scope="col">Artículo</th><th scope="col" class="text-right">Cantidad</th>@if (showReceived()) { <th scope="col" class="text-right">Recibido</th><th scope="col" class="text-right">Falta</th> }<th scope="col" class="text-right">P. unitario</th><th scope="col" class="text-right">Importe</th></tr></thead>
              <tbody>
                @for (i of o.items; track i.id) {
                  <tr>
                    <td class="font-medium text-slate-800">{{ i.description }}</td>
                    <td class="text-right tabular">{{ +i.quantity }} {{ i.unit }}</td>
                    @if (showReceived()) {
                      <td class="text-right tabular">{{ +i.received_quantity }}</td>
                      <td class="text-right tabular" [class]="missing(i) > 0 ? 'font-semibold text-warning-800' : 'text-success-600'">{{ missing(i) > 0 ? missing(i) + ' ' + i.unit : 'Completo' }}</td>
                    }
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
          <sd-card class="mt-6" [title]="'Lo que registró ' + o.company?.name">
            <ul class="space-y-3 text-sm">
              @for (r of o.receipts; track r.id) {
                <li class="rounded-lg bg-slate-50 px-4 py-3">
                  <p class="font-medium text-slate-800">
                    {{ receiptLabel[r.status] }}
                    <span class="font-normal text-slate-500">· {{ r.at | sdDate }}@if (r.by) { · {{ r.by }} }</span>
                  </p>
                  <p class="mt-1 text-slate-600">{{ receiptSummary(o, r) }}</p>
                  @if (r.notes) { <p class="mt-1 text-slate-500">“{{ r.notes }}”</p> }
                </li>
              }
            </ul>
          </sd-card>
        }

        <sd-modal title="¿No puedes surtir esta orden?" [description]="o.company?.name + ' recibirá tu motivo y podrá elegir otro proveedor. No podrás aceptarla después.'" [(open)]="declineOpen">
          <fieldset>
            <legend class="mb-2 text-sm font-medium text-slate-800">Motivo <span class="text-danger-600" aria-hidden="true">*</span></legend>
            <div class="space-y-2">
              @for (r of reasons; track r.value) {
                <label class="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5 text-sm hover:bg-slate-50 has-checked:border-primary-600 has-checked:bg-primary-50/60">
                  <input type="radio" name="decline-reason" [checked]="reason() === r.value" (change)="reason.set(r.value)" /> {{ r.label }}
                </label>
              }
            </div>
          </fieldset>
          <sd-field class="mt-4 block" [label]="reason() === 'other' ? 'Cuéntale el motivo' : 'Comentario (opcional)'" for="decline-note" [required]="reason() === 'other'" [error]="declineError()"
            [hint]="declineNote().length + ' / ' + noteLimit">
            <textarea sdInput id="decline-note" rows="3" [maxLength]="noteLimit" [ngModel]="declineNote()" (ngModelChange)="declineNote.set($event)"></textarea>
          </sd-field>
          <ng-container modalActions>
            <button sdButton variant="secondary" type="button" (click)="declineOpen.set(false)">Cancelar</button>
            <button sdButton variant="danger" type="button" [loading]="busy()" [disabled]="!canDecline()" (click)="decline()">Rechazar orden</button>
          </ng-container>
        </sd-modal>

        @if (next(); as n) {
          <sd-modal [title]="n.label + '?'" [description]="'Se avisará a ' + o.company?.name + ' del cambio en ' + o.folio + '.'" [(open)]="confirmOpen">
            @if (n.status === 'delivered') {
              <sd-field label="Nota de entrega" for="delivery-note" [hint]="note().length + ' / ' + noteLimit + ' · Opcional. Ej. número de guía.'">
                <textarea sdInput id="delivery-note" rows="3" [maxLength]="noteLimit" [ngModel]="note()" (ngModelChange)="note.set($event)"
                  placeholder="Guía DHL 4455, 3 tarimas…"></textarea>
              </sd-field>
            }
            <ng-container modalActions>
              <button sdButton variant="secondary" type="button" (click)="confirmOpen.set(false)">Cancelar</button>
              <button sdButton type="button" [loading]="busy()" (click)="advance()">Confirmar</button>
            </ng-container>
          </sd-modal>
        }
      }
    </sd-detail-frame>
  `,
})
export class OrderPage {
  readonly id = input.required<string>();
  private readonly api = inject(SupplierOrdersApi);
  private readonly toast = inject(ToastService);

  protected readonly res = rxResource({ params: () => Number(this.id()), stream: ({ params }) => this.api.get(params) });
  /** Spec 039: se actualiza con avisos nuevos. */
  private readonly live = onLiveChange(['order_'], () => this.res.reload());
  protected readonly o = computed(() => this.res.value()?.data);
  protected readonly next = computed(() => {
    const s = this.o()?.next_supplier_status;
    return s ? { status: s, ...NEXT_ACTION[s]! } : null;
  });
  protected readonly confirmOpen = signal(false);
  protected readonly note = signal('');
  protected readonly noteLimit = NOTE_LIMIT;
  protected readonly showReceived = computed(() => {
    const o = this.o();
    return !!o && (['delivered', 'closed'].includes(o.status) || (o.items ?? []).some((i) => +i.received_quantity > 0));
  });
  protected readonly missing = missingQuantity;
  protected readonly receiptLabel = RECEIPT_LABEL;

  protected receiptSummary(o: NonNullable<ReturnType<OrderPage['o']>>, r: NonNullable<typeof o.receipts>[number]): string {
    return r.items
      .map((ri) => { const item = o.items?.find((i) => i.id === ri.purchase_order_item_id); return item ? `${+ri.quantity} ${item.unit} de ${item.description}` : ''; })
      .filter(Boolean).join(' · ');
  }
  protected readonly busy = signal(false);
  protected readonly downloading = signal(false);

  /** Spec 071: rechazar una orden emitida. */
  protected readonly reasons = DECLINE_REASONS;
  protected readonly declineOpen = signal(false);
  protected readonly reason = signal<DeclineReason | null>(null);
  protected readonly declineNote = signal('');
  protected readonly declineError = signal<string | undefined>(undefined);
  protected readonly canDecline = computed(() => !!this.reason() && (this.reason() !== 'other' || this.declineNote().trim().length > 0));

  protected openDecline() {
    this.reason.set(null);
    this.declineNote.set('');
    this.declineError.set(undefined);
    this.declineOpen.set(true);
  }

  protected async decline() {
    const o = this.o();
    const reason = this.reason();
    if (!o || !reason) return;
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.decline(o.id, reason, this.declineNote()));
      this.declineOpen.set(false);
      this.toast.success(`Avisamos a ${o.company?.name} que no puedes surtir ${o.folio}.`);
      this.res.reload();
    } catch (e) {
      const err = toApiError(e);
      this.declineError.set(err.fields['note'] ?? err.fields['reason']);
      if (!Object.keys(err.fields).length) this.toast.error(err.message);
    } finally {
      this.busy.set(false);
    }
  }

  protected async advance() {
    const o = this.o();
    const n = this.next();
    if (!o || !n) return;
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.advance(o.id, n.status, n.status === 'delivered' ? this.note() : undefined));
      this.note.set('');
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
