import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  LucideArrowLeft, LucideBadgeCheck, LucideCalendarClock, LucideClock, LucideCreditCard, LucideTrophy, LucideTruck, LucideTrendingDown,
  LucideUsers, LucideCircleX, LucideHourglass,
} from '@lucide/angular';
import {
  MoneyPipe, RelativePipe, SdButton, SdCard, SdDatePipe, SdEmptyState, SdField, SdInput, SdModal, SdPriorityBadge, SdSkeleton, SdStatusBadge,
  SdTimeline, ToastService, formatMoney, toApiError,
} from 'ui';
import { OrdersApi } from '../orders/orders.api';
import { QuoteCard, SourcingApi } from './sourcing.api';

const INVITE_LABEL: Record<string, string> = { invited: 'Sin abrir', viewed: 'La vio, sin cotizar', declined: 'Declinó', quoted: 'Cotizó' };

/** Comparador de cotizaciones (spec 005 · CA-6, CA-7). El corazón de Sonder. */
@Component({
  selector: 'app-comparison-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, SdCard, SdButton, SdSkeleton, SdEmptyState, SdStatusBadge, SdPriorityBadge, SdModal, SdField, SdInput, SdTimeline,
    MoneyPipe, SdDatePipe, RelativePipe, LucideArrowLeft, LucideTrophy, LucideTruck, LucideCreditCard, LucideCalendarClock, LucideClock,
    LucideBadgeCheck, LucideTrendingDown, LucideUsers, LucideCircleX, LucideHourglass],
  template: `
    <a routerLink="/cotizaciones" class="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
      <svg lucideArrowLeft size="16" aria-hidden="true"></svg> Cotizaciones
    </a>

    @if (res.isLoading() && !res.hasValue()) {
      <sd-skeleton class="h-8 w-96" />
      <div class="mt-6 grid gap-4 md:grid-cols-3">@for (i of [1,2,3]; track i) { <sd-skeleton class="h-64 rounded-xl" /> }</div>
    } @else if (res.error()) {
      <sd-card><sd-empty-state title="No encontramos esta solicitud de cotización" description="Puede que no exista o que no tengas acceso.">
        <a sdButton variant="secondary" routerLink="/cotizaciones">Volver</a>
      </sd-empty-state></sd-card>
    } @else if (c(); as c) {
      @let rfq = c.rfq;
      <!-- Encabezado -->
      <header class="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-sm font-semibold text-slate-500 tabular">{{ rfq.folio }}</span>
            <sd-status-badge [status]="rfq.status" />
            @if (rfq.purchase_request; as pr) { <sd-priority-badge [priority]="pr.priority" /> }
          </div>
          <h1 class="mt-1 text-2xl font-semibold tracking-tight text-navy-900">{{ rfq.purchase_request?.title }}</h1>
          <p class="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-slate-500">
            <a [routerLink]="['/solicitudes', rfq.purchase_request?.id]" class="font-medium text-primary-600 hover:underline">{{ rfq.purchase_request?.folio }}</a>
            <span>Se necesita el {{ rfq.purchase_request?.needed_by | sdDate }}</span>
            <span class="inline-flex items-center gap-1" [class.text-orange-600]="rfq.accepting_quotes">
              <svg lucideCalendarClock size="14" aria-hidden="true"></svg>
              {{ rfq.accepting_quotes ? 'Cierra ' + (rfq.due_at | relative) : 'Cerró el ' + (rfq.due_at | sdDate: true) }}
            </span>
          </p>
        </div>
        @if (rfq.status === 'open') {
          <button sdButton variant="ghost" class="!text-danger-600" (click)="cancelOpen.set(true)">Cancelar solicitud de cotización</button>
        }
        @if (rfq.status === 'awarded') {
          @if (rfq.purchase_request?.purchase_order_id; as poId) {
            <a sdButton variant="secondary" [routerLink]="['/ordenes', poId]">Ver orden de compra</a>
          } @else {
            <button sdButton [loading]="busy()" (click)="issueOrder()">Generar orden de compra</button>
          }
        }
      </header>

      <!-- Resumen -->
      <div class="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="rounded-[var(--radius-card)] border border-slate-200 bg-white p-5">
          <p class="flex items-center gap-2 text-sm font-medium text-slate-500"><svg lucideUsers size="16" aria-hidden="true"></svg> Respuestas</p>
          <p class="tabular mt-1 text-2xl font-semibold text-navy-900">{{ c.summary.received }} <span class="text-base font-normal text-slate-400">de {{ c.summary.invited }}</span></p>
          <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            <div class="h-full rounded-full bg-primary-600" [style.width.%]="c.summary.received / (c.summary.invited || 1) * 100"></div>
          </div>
        </div>
        <div class="rounded-[var(--radius-card)] border border-slate-200 bg-white p-5">
          <p class="flex items-center gap-2 text-sm font-medium text-slate-500"><svg lucideTrophy size="16" aria-hidden="true"></svg> Mejor total</p>
          <p class="tabular mt-1 text-2xl font-semibold text-navy-900">{{ c.summary.best_total ? (c.summary.best_total | money) : '—' }}</p>
          <p class="mt-1 text-xs text-slate-500">IVA incluido</p>
        </div>
        <div class="rounded-[var(--radius-card)] border border-slate-200 bg-white p-5">
          <p class="flex items-center gap-2 text-sm font-medium text-slate-500"><svg lucideTrendingDown size="16" aria-hidden="true"></svg> Contra lo estimado</p>
          @if (savings(); as s) {
            <p class="tabular mt-1 text-2xl font-semibold" [class]="s.amount >= 0 ? 'text-success-600' : 'text-danger-600'">
              {{ s.amount >= 0 ? '−' : '+' }}{{ abs(s.amount) | money }}
            </p>
            <p class="mt-1 text-xs text-slate-500">{{ s.amount >= 0 ? 'Ahorro' : 'Sobrecosto' }} de {{ abs(s.pct) }}% vs {{ c.summary.estimated_total | money }} estimado</p>
          } @else { <p class="mt-1 text-2xl font-semibold text-slate-300">—</p> }
        </div>
        <div class="rounded-[var(--radius-card)] border border-slate-200 bg-white p-5">
          <p class="text-sm font-medium text-slate-500">Sin respuesta</p>
          @if (c.pending_suppliers.length === 0) {
            <p class="mt-1 text-sm text-slate-600">Todos respondieron.</p>
          } @else {
            <ul class="mt-2 space-y-1.5">
              @for (p of c.pending_suppliers; track p.id) {
                <li class="flex items-center justify-between gap-2 text-sm">
                  <span class="truncate text-slate-700">{{ p.name }}</span>
                  <span class="inline-flex shrink-0 items-center gap-1 text-xs" [class]="p.status === 'declined' ? 'text-slate-400' : 'text-orange-600'">
                    @if (p.status === 'declined') { <svg lucideCircleX size="12"></svg> } @else { <svg lucideHourglass size="12"></svg> }
                    {{ inviteLabel(p.status) }}
                  </span>
                </li>
              }
            </ul>
          }
        </div>
      </div>

      @if (c.quotations.length === 0) {
        <sd-card>
          <sd-empty-state title="Esperando cotizaciones" [description]="'Invitaste a ' + c.summary.invited + ' proveedores. Aquí aparecerán sus propuestas para compararlas lado a lado.'">
            <svg emptyIcon lucideHourglass size="22"></svg>
          </sd-empty-state>
        </sd-card>
      } @else {
        <!-- Tarjetas por cotización -->
        <h2 class="mb-3 text-lg font-semibold text-navy-900">Propuestas</h2>
        <p class="mb-4 text-sm text-slate-500">Ordenadas por total. El precio no es todo: compara también entrega y condiciones de pago antes de elegir.</p>
        <div class="mb-8 grid gap-4" [class]="c.quotations.length >= 3 ? 'md:grid-cols-2 xl:grid-cols-3' : 'md:grid-cols-2'">
          @for (q of c.quotations; track q.quotation_id; let i = $index) {
            <article class="relative flex flex-col rounded-[var(--radius-card)] border bg-white p-5 transition-shadow"
              [class]="cardClass(q)" [attr.aria-label]="'Cotización de ' + q.supplier.name">
              @if (q.status === 'selected') {
                <span class="absolute -top-3 left-5 inline-flex items-center gap-1 rounded-full bg-success-600 px-3 py-1 text-xs font-semibold text-white shadow-sm">
                  <svg lucideBadgeCheck size="14" aria-hidden="true"></svg> Seleccionada
                </span>
              }
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-xs font-semibold uppercase tracking-wider text-slate-400">#{{ i + 1 }}</p>
                  <h3 class="truncate text-base font-semibold text-navy-900">{{ q.supplier.name }}</h3>
                  @if (q.supplier.city) { <p class="text-xs text-slate-500">{{ q.supplier.city }}</p> }
                </div>
                <div class="flex flex-col items-end gap-1">
                  @if (q.badges.includes('best_price')) {
                    <span class="inline-flex items-center gap-1 rounded-full bg-success-50 px-2 py-0.5 text-xs font-semibold text-success-800 ring-1 ring-success-600/30"><svg lucideTrophy size="12"></svg> Mejor precio</span>
                  }
                  @if (q.badges.includes('fastest')) {
                    <span class="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-xs font-semibold text-primary-700 ring-1 ring-primary-500/30"><svg lucideTruck size="12"></svg> Entrega más rápida</span>
                  }
                </div>
              </div>

              <p class="tabular mt-4 text-3xl font-semibold tracking-tight text-navy-900">{{ q.total | money }}</p>
              <p class="mt-0.5 text-xs text-slate-500 tabular">
                {{ q.subtotal | money }} + IVA {{ +q.tax_rate }}%
                @if (+q.diff_vs_best > 0) { · <span class="font-medium text-danger-600">+{{ q.diff_vs_best | money }} (+{{ q.diff_pct }}%)</span> }
              </p>

              <dl class="mt-4 space-y-2.5 border-t border-slate-100 pt-4 text-sm">
                <div class="flex items-center justify-between gap-2">
                  <dt class="flex items-center gap-2 text-slate-500"><svg lucideTruck size="15" aria-hidden="true"></svg> Entrega</dt>
                  <dd class="font-medium text-slate-800">{{ q.delivery_days === 0 ? 'Inmediata' : q.delivery_days + (q.delivery_days === 1 ? ' día' : ' días') }}</dd>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <dt class="flex items-center gap-2 text-slate-500"><svg lucideCreditCard size="15" aria-hidden="true"></svg> Pago</dt>
                  <dd class="text-right font-medium text-slate-800">{{ q.payment_terms }}</dd>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <dt class="flex items-center gap-2 text-slate-500"><svg lucideClock size="15" aria-hidden="true"></svg> Vigencia</dt>
                  <dd class="font-medium text-slate-800">hasta {{ q.valid_until | sdDate }}</dd>
                </div>
              </dl>
              @if (q.notes) { <p class="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">“{{ q.notes }}”</p> }

              <div class="mt-auto pt-5">
                @if (rfq.status === 'open') {
                  <button sdButton class="w-full" [variant]="q.badges.length ? 'primary' : 'secondary'" (click)="choose(q)">Elegir esta cotización</button>
                } @else if (q.status === 'discarded') {
                  <p class="text-center text-xs text-slate-400">Descartada</p>
                }
              </div>
            </article>
          }
        </div>

        <!-- Matriz artículo × proveedor -->
        <sd-card title="Comparación por artículo" subtitle="Precio unitario e importe. En verde, el mejor precio de cada artículo." [padded]="false">
          <div class="overflow-x-auto pt-3">
            <table class="w-full min-w-[640px] text-sm">
              <thead>
                <tr class="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th scope="col" class="sticky left-0 bg-slate-50 px-4 py-3">Artículo</th>
                  @for (q of c.quotations; track q.quotation_id) {
                    <th scope="col" class="px-4 py-3 text-right" [class.text-success-800]="q.status === 'selected'">{{ q.supplier.name }}</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (row of c.rows; track row.item_id) {
                  <tr class="border-t border-slate-100">
                    <th scope="row" class="sticky left-0 bg-white px-4 py-3 text-left font-normal">
                      <p class="font-medium text-slate-800">{{ row.description }}</p>
                      <p class="text-xs text-slate-500 tabular">{{ +row.quantity }} {{ row.unit }}{{ row.estimated_unit_price ? ' · est. ' + money(row.estimated_unit_price) : '' }}</p>
                    </th>
                    @for (q of c.quotations; track q.quotation_id) {
                      @let p = row.prices[q.quotation_id];
                      <td class="px-4 py-3 text-right tabular" [class]="p?.is_best ? 'bg-success-50/70' : ''">
                        @if (p) {
                          <p class="font-medium" [class]="p.is_best ? 'text-success-800' : 'text-slate-800'">{{ p.unit_price | money }}</p>
                          <p class="text-xs text-slate-500">{{ p.amount | money }}</p>
                        } @else { <span class="text-slate-300">—</span> }
                      </td>
                    }
                  </tr>
                }
              </tbody>
              <tfoot class="border-t-2 border-slate-200 text-sm">
                <tr><th scope="row" class="sticky left-0 bg-white px-4 py-2 text-left font-medium text-slate-500">Subtotal</th>
                  @for (q of c.quotations; track q.quotation_id) { <td class="px-4 py-2 text-right tabular">{{ q.subtotal | money }}</td> }</tr>
                <tr><th scope="row" class="sticky left-0 bg-white px-4 py-2 text-left font-medium text-slate-500">IVA</th>
                  @for (q of c.quotations; track q.quotation_id) { <td class="px-4 py-2 text-right tabular">{{ q.tax | money }}</td> }</tr>
                <tr class="bg-slate-50"><th scope="row" class="sticky left-0 bg-slate-50 px-4 py-3 text-left font-semibold text-navy-900">Total</th>
                  @for (q of c.quotations; track q.quotation_id) {
                    <td class="px-4 py-3 text-right text-base font-semibold tabular" [class]="q.badges.includes('best_price') ? 'text-success-800' : 'text-navy-900'">{{ q.total | money }}</td>
                  }</tr>
                <tr><th scope="row" class="sticky left-0 bg-white px-4 py-2 text-left font-medium text-slate-500">Entrega</th>
                  @for (q of c.quotations; track q.quotation_id) {
                    <td class="px-4 py-2 text-right" [class]="q.badges.includes('fastest') ? 'font-semibold text-primary-700' : ''">{{ q.delivery_days }} días</td>
                  }</tr>
                <tr><th scope="row" class="sticky left-0 bg-white px-4 py-2 text-left font-medium text-slate-500">Pago</th>
                  @for (q of c.quotations; track q.quotation_id) { <td class="px-4 py-2 text-right">{{ q.payment_terms }}</td> }</tr>
              </tfoot>
            </table>
          </div>
        </sd-card>
      }

      @if (rfq.timeline?.length) {
        <sd-card class="mt-6" title="Historial"><sd-timeline [entries]="rfq.timeline!" /></sd-card>
      }

      <!-- Confirmar adjudicación -->
      <sd-modal title="Confirmar proveedor" [description]="'Se adjudicará ' + rfq.folio + ' y se notificará a todos los proveedores.'"
        [open]="!!choosing()" (openChange)="!$event && choosing.set(null)">
        @if (choosing(); as q) {
          <div class="rounded-lg border border-slate-200 p-4">
            <p class="font-semibold text-navy-900">{{ q.supplier.name }}</p>
            <p class="tabular mt-1 text-2xl font-semibold text-navy-900">{{ q.total | money }}</p>
            <p class="mt-1 text-sm text-slate-500">Entrega en {{ q.delivery_days }} días · {{ q.payment_terms }}</p>
          </div>
          @if (!q.badges.includes('best_price')) {
            <p class="mt-4 rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-800">
              No es la opción más barata (+{{ q.diff_vs_best | money }}). Escribe el motivo para dejarlo en el historial.
            </p>
          }
          <sd-field class="mt-4 block" label="Motivo de la elección" for="reason" [hint]="q.badges.includes('best_price') ? 'Opcional.' : 'Recomendado.'">
            <textarea sdInput id="reason" rows="2" [(ngModel)]="reason" placeholder="Ej. Entrega antes del colado programado."></textarea>
          </sd-field>
        }
        <ng-container modalActions>
          <button sdButton variant="secondary" type="button" (click)="choosing.set(null)">Cancelar</button>
          <button sdButton type="button" [loading]="busy()" (click)="award()">Confirmar y adjudicar</button>
        </ng-container>
      </sd-modal>

      <sd-modal title="¿Cancelar la solicitud de cotización?" description="Los proveedores ya no podrán cotizar y la solicitud volverá a estar aprobada." [(open)]="cancelOpen">
        <ng-container modalActions>
          <button sdButton variant="secondary" type="button" (click)="cancelOpen.set(false)">No</button>
          <button sdButton variant="danger" type="button" [loading]="busy()" (click)="cancel()">Sí, cancelar</button>
        </ng-container>
      </sd-modal>
    }
  `,
})
export class ComparisonPage {
  readonly id = input.required<string>();
  private readonly api = inject(SourcingApi);
  private readonly toast = inject(ToastService);
  private readonly orders = inject(OrdersApi);
  private readonly router = inject(Router);

  protected readonly res = rxResource({ params: () => Number(this.id()), stream: ({ params }) => this.api.comparison(params) });
  protected readonly c = computed(() => this.res.value()?.data);
  protected readonly savings = computed(() => {
    const s = this.c()?.summary;
    if (!s?.best_total || !+s.estimated_total) return null;
    const amount = +s.estimated_total - +s.best_total;
    return { amount, pct: Math.round((amount / +s.estimated_total) * 1000) / 10 };
  });
  protected readonly choosing = signal<QuoteCard | null>(null);
  protected readonly cancelOpen = signal(false);
  protected readonly busy = signal(false);
  protected reason = '';

  protected abs(n: number) { return Math.abs(n); }
  protected money(v: string) { return formatMoney(v); }
  protected inviteLabel(s: string) { return INVITE_LABEL[s] ?? s; }
  protected cardClass(q: QuoteCard) {
    if (q.status === 'selected') return 'border-success-600 ring-2 ring-success-600/20 shadow-sm';
    if (q.status === 'discarded') return 'border-slate-200 opacity-60';
    return q.badges.length ? 'border-primary-200 hover:shadow-md' : 'border-slate-200 hover:shadow-md';
  }

  protected choose(q: QuoteCard) {
    this.reason = '';
    this.choosing.set(q);
  }

  protected async award() {
    const q = this.choosing();
    const rfq = this.c()?.rfq;
    if (!q || !rfq) return;
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.award(rfq.id, q.quotation_id, this.reason.trim() || undefined));
      this.choosing.set(null);
      this.toast.success(`Elegiste a ${q.supplier.name}. Notificamos a todos los proveedores.`);
      this.res.reload();
    } catch (e) {
      this.toast.error(toApiError(e).message);
    } finally {
      this.busy.set(false);
    }
  }

  protected async issueOrder() {
    const rfq = this.c()?.rfq;
    if (!rfq?.awarded_quotation_id) return;
    this.busy.set(true);
    try {
      const res = await firstValueFrom(this.orders.fromQuotation(rfq.awarded_quotation_id));
      this.toast.success(`${res.data.folio} emitida y enviada al proveedor.`);
      await this.router.navigate(['/ordenes', res.data.id]);
    } catch (e) {
      this.toast.error(toApiError(e).message);
    } finally {
      this.busy.set(false);
    }
  }

  protected async cancel() {
    const rfq = this.c()?.rfq;
    if (!rfq) return;
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.cancel(rfq.id));
      this.cancelOpen.set(false);
      this.toast.success(`${rfq.folio} cancelada.`);
      this.res.reload();
    } catch (e) {
      this.toast.error(toApiError(e).message);
    } finally {
      this.busy.set(false);
    }
  }
}
