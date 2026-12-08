import { ChangeDetectionStrategy, Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  LucideArrowLeft, LucideBadgeCheck, LucideCalendarClock, LucideTrophy, LucideTruck,
  LucideHourglass, LucideChevronRight, LucideSearch, LucidePaperclip,
} from '@lucide/angular';
import { AuthStore, MoneyPipe, RelativePipe, SdButton, SdCard, SdDatePipe, SdEmptyState, SdField, SdInput, SdModal, SdPriorityBadge, SdSkeleton, SdStatusBadge, SdTimeline, ToastService, formatMoney, toApiError, SdHelp, SdTerm, onLiveChange } from 'ui';
import { OrdersApi } from '../orders/orders.api';
import { QuoteCard, SourcingApi } from './sourcing.api';
import { CaptureQuoteModal } from './capture-quote-modal';
import { NewRfqModal } from './new-rfq-modal';
import { QuoteFilter, countByFilter, filterQuotes, initials } from './comparison-filters';
import { buildBars, buildVerdict, diffVsBest, estimatePct } from './comparison-insights';


/** Comparador de cotizaciones (spec 005 · CA-6, CA-7; estilo spec 008). El corazón de Sonder. */
@Component({
  selector: 'app-comparison-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NewRfqModal, SdTerm, SdHelp, FormsModule, RouterLink, SdCard, SdButton, SdSkeleton, SdEmptyState, SdStatusBadge, SdPriorityBadge, SdModal, SdField, SdInput, SdTimeline,
    MoneyPipe, SdDatePipe, RelativePipe, LucideArrowLeft, LucideTrophy, LucideTruck, LucideCalendarClock, 
    LucideBadgeCheck, LucideHourglass, LucideChevronRight, LucideSearch, LucidePaperclip, DecimalPipe, CaptureQuoteModal],
  template: `
    <a routerLink="/cotizaciones" class="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
      <svg lucideArrowLeft size="16" aria-hidden="true"></svg> Cotizaciones
    </a>

    @if (res.isLoading() && !res.hasValue()) {
      <sd-skeleton class="h-8 w-96" />
      <sd-skeleton class="mt-6 h-28 rounded-xl" />
      <div class="mt-6 flex gap-2">@for (i of [1,2,3]; track i) { <sd-skeleton class="h-8 w-28 rounded-full" /> }</div>
      <div class="mt-3 space-y-2">@for (i of [1,2,3,4]; track i) { <sd-skeleton class="h-14 rounded-lg" /> }</div>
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
        <sd-help topic="comparison" />
      </header>

      <!-- Spec 074: la cotización cancelada ofrece el siguiente paso -->
      @if (rfq.status === 'cancelled' && rfq.purchase_request; as pr) {
        <section class="mb-6 rounded-[var(--radius-card)] border border-slate-200 bg-white p-5" aria-labelledby="cancelled-title">
          <h2 id="cancelled-title" class="text-base font-semibold text-navy-900">Cancelaste esta solicitud de cotización</h2>
          @if (canRequote()) {
            <p class="mt-1 text-sm text-slate-600">La solicitud {{ pr.folio }} sigue aprobada. Puedes volver a pedir cotizaciones o comprar directo.</p>
            <div class="mt-4 flex flex-wrap gap-2">
              <button sdButton (click)="requoteOpen.set(true)">Volver a pedir cotizaciones</button>
              <a sdButton variant="secondary" [routerLink]="['/solicitudes', pr.id]" [queryParams]="{ comprar: 1 }">Compra directa</a>
            </div>
            <app-new-rfq-modal [requestId]="pr.id" [requestFolio]="pr.folio" [requestTitle]="pr.title"
              [initialSupplierIds]="previousSupplierIds()" [initialNotes]="rfq.notes" [(open)]="requoteOpen" />
          } @else {
            <p class="mt-1 text-sm text-slate-600">La solicitud {{ pr.folio }} ya siguió su curso. <a [routerLink]="['/solicitudes', pr.id]" class="font-medium text-primary-600 hover:underline">Ver solicitud</a></p>
          }
        </section>
      }

      <!-- Resumen: una franja de 4 KPIs (spec 008 · CA-1) -->
      <section aria-label="Resumen" class="mb-6 grid overflow-hidden rounded-[var(--radius-card)] border border-slate-200 bg-white sm:grid-cols-2 xl:grid-cols-4
        divide-y divide-slate-200 sm:divide-y-0 [&>*]:border-slate-200 sm:[&>*:nth-child(odd)]:border-r xl:[&>*:not(:last-child)]:border-r sm:[&>*:nth-child(-n+2)]:border-b xl:[&>*]:!border-b-0">
        <div class="p-4">
          <p class="text-sm text-slate-500">Respuestas</p>
          <p class="tabular mt-3 text-2xl font-semibold text-navy-900">{{ c.summary.received }} <span class="text-base font-normal text-slate-400">de {{ c.summary.invited }}</span></p>
          <p class="mt-1 text-xs text-slate-500">{{ c.summary.invited ? (c.summary.received / c.summary.invited * 100 | number: '1.0-0') : 0 }}% de los invitados</p>
        </div>
        <div class="p-4">
          <p class="text-sm text-slate-500">Mejor total</p>
          <p class="tabular mt-3 text-2xl font-semibold text-navy-900">{{ c.summary.best_total ? (c.summary.best_total | money) : '—' }}</p>
          <p class="mt-1 text-xs text-slate-500">IVA incluido</p>
        </div>
        <div class="p-4">
          <p class="text-sm text-slate-500">Contra lo estimado</p>
          @if (savings(); as s) {
            <p class="tabular mt-3 text-2xl font-semibold" [class]="s.amount >= 0 ? 'text-success-600' : 'text-danger-600'">{{ s.amount >= 0 ? '−' : '+' }}{{ abs(s.amount) | money }}</p>
            <p class="mt-1 text-xs text-slate-500">{{ s.amount >= 0 ? 'Ahorro' : 'Sobrecosto' }} de {{ abs(s.pct) }}% vs {{ c.summary.estimated_total | money }}</p>
          } @else {
            <p class="mt-3 text-2xl font-semibold text-slate-300">—</p>
            <p class="mt-1 text-xs text-slate-500">Sin estimado o sin cotizaciones</p>
          }
        </div>
        <div class="p-4">
          <p class="text-sm text-slate-500">Sin respuesta</p>
          <p class="tabular mt-3 text-2xl font-semibold text-navy-900">{{ pad(c.pending_suppliers.length) }}</p>
          <p class="mt-1 truncate text-xs text-slate-500" [title]="pendingNames()">{{ c.pending_suppliers.length ? pendingNames() : 'Todos respondieron' }}</p>
        </div>
      </section>

      <!-- Esperando respuesta + captura por compras (spec 012) -->
      @if (c.pending_suppliers.length && rfq.status === 'open') {
        <section aria-labelledby="pending-title" class="mb-6 rounded-[var(--radius-card)] border border-slate-200 bg-white">
          <div class="border-b border-slate-200 px-5 py-3">
            <h2 id="pending-title" class="text-sm font-semibold text-navy-900">Esperando respuesta</h2>
            <p class="text-xs text-slate-500">Si un proveedor te dio su precio por teléfono, correo o en persona, captúralo aquí.</p>
          </div>
          <ul class="divide-y divide-slate-100">
            @for (p of c.pending_suppliers; track p.id) {
              <li class="flex flex-wrap items-center gap-3 px-5 py-3">
                <span class="grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600" aria-hidden="true">{{ initials(p.name) }}</span>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-medium text-slate-800">{{ p.name }}</p>
                  <p class="text-xs text-slate-500">{{ p.has_portal === false ? 'Sin acceso a Sonder: captura su cotización' : pendingLabel(p.status) }}</p>
                </div>
                <button sdButton size="sm" variant="secondary" type="button" (click)="openCapture(p)">Capturar cotización</button>
              </li>
            }
          </ul>
        </section>
      }

      @if (c.quotations.length === 0) {
        <sd-card>
          <sd-empty-state [title]="rfq.status === 'cancelled' ? 'No llegaron cotizaciones' : 'Esperando cotizaciones'"
            [description]="rfq.status === 'cancelled' ? 'Cancelaste antes de recibir propuestas.' : 'Invitaste a ' + c.summary.invited + ' proveedores. Aquí aparecerán sus propuestas para compararlas lado a lado.'">
            <svg emptyIcon lucideHourglass size="22"></svg>
          </sd-empty-state>
        </sd-card>
      } @else {
        <!-- Resumen de la comparación (spec 013) -->
        <section aria-labelledby="verdict-title" class="mb-6 rounded-[var(--radius-card)] border border-slate-200 bg-white">
          @if (verdict(); as v) {
            <div class="border-b border-slate-200 px-5 py-4">
              <h2 id="verdict-title" class="tabular text-base font-semibold text-navy-900">{{ v.headline }}</h2>
              @for (d of v.details; track $index) { <p class="tabular mt-1 text-sm text-slate-600">{{ d }}</p> }
            </div>
          }

          @if (bars().length > 1) {
            <div class="px-5 py-4">
              <div class="mb-2 hidden grid-cols-[minmax(9rem,12rem)_1fr_9rem] gap-4 text-xs text-slate-500 md:grid">
                <span>Proveedor</span><span class="inline-flex items-center gap-1">Total con IVA <sd-term term="iva" /></span><span>Entrega</span>
              </div>
              <ul class="divide-y divide-slate-100">
                @for (b of bars(); track b.quotationId) {
                  <li class="grid gap-x-4 gap-y-1 py-2.5 md:grid-cols-[minmax(9rem,12rem)_1fr_9rem] md:items-center">
                    <span class="truncate text-sm text-slate-800">{{ b.supplier }}</span>
                    <div class="flex items-center gap-3">
                      <div class="relative h-3 flex-1 rounded-sm bg-slate-100" aria-hidden="true">
                        <div class="absolute inset-y-0 left-0 rounded-sm" [class]="b.cheapest ? 'bg-success-600' : 'bg-slate-400'" [style.width.%]="b.totalPct"></div>
                        @if (estimateLine(); as e) { <div class="absolute -inset-y-1.5 border-l border-dashed border-slate-500" [style.left.%]="e"></div> }
                      </div>
                      <span class="tabular w-32 shrink-0 text-right text-sm" [class]="b.cheapest ? 'font-semibold text-success-700' : 'text-slate-800'">
                        {{ b.total | money }}
                      </span>
                    </div>
                    <span class="text-sm md:text-right" [class]="b.fastest ? 'font-semibold text-slate-900' : 'text-slate-600'">
                      {{ days(b.days) }}@if (b.fastest) {<span class="text-slate-500 font-normal"> · más rápida</span>}
                    </span>
                    @if (b.cheapest || b.overEstimate) {
                      <p class="text-xs md:col-start-2 md:col-end-4" [class]="b.overEstimate ? 'text-danger-600' : 'text-success-700'">
                        {{ b.cheapest ? 'La más barata' : '' }}{{ b.cheapest && b.overEstimate ? ' · ' : '' }}{{ b.overEstimate ? money(b.overEstimate + '') + ' arriba de lo estimado' : '' }}
                      </p>
                    }
                  </li>
                }
              </ul>
              @if (estimateLine() !== null) {
                <p class="mt-3 text-xs text-slate-500">
                  <span class="mr-1 inline-block h-3 -mb-0.5 border-l border-dashed border-slate-500" aria-hidden="true"></span>
                  Línea punteada: lo que se estimó gastar <sd-term term="estimado" /> ({{ c.summary.estimated_total | money }}).
                </p>
              }
            </div>
          }
        </section>

        <!-- Filtros (CA-2) -->
        <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Filtrar propuestas" class="flex flex-wrap gap-2">
            @for (f of filters(); track f.key) {
              <button type="button" (click)="filter.set(f.key)" [attr.aria-pressed]="filter() === f.key"
                class="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors"
                [class]="filter() === f.key ? 'border-slate-900 bg-white text-slate-900 ring-1 ring-slate-900' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'">
                <span class="size-1.5 rounded-full" [class]="f.dot" aria-hidden="true"></span>
                {{ f.label }} <span class="tabular text-slate-400">{{ counts()[f.key] }}</span>
              </button>
            }
          </div>
          <label class="relative block w-full sm:w-64">
            <span class="sr-only">Buscar proveedor</span>
            <svg lucideSearch size="15" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true"></svg>
            <input type="search" [ngModel]="query()" (ngModelChange)="query.set($event)" maxlength="100" placeholder="Buscar proveedor por nombre"
              class="h-8 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm placeholder:text-slate-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20" />
          </label>
        </div>

        <!-- Tabla de propuestas (CA-3, CA-4, CA-5) -->
        <div class="mb-8 overflow-x-auto rounded-[var(--radius-card)] border border-slate-200 bg-white">
          <table class="w-full min-w-[880px] text-sm">
            <caption class="sr-only">Propuestas ordenadas por total</caption>
            <thead>
              <tr class="border-b border-slate-200 bg-slate-50 text-left text-xs font-medium text-slate-500">
                <th scope="col" class="sticky left-0 z-10 bg-slate-50 py-2.5 pl-4 pr-3">Proveedor</th>
                <th scope="col" class="px-3 py-2.5 text-right">Total</th>
                <th scope="col" class="px-3 py-2.5 text-right">Vs mejor</th>
                <th scope="col" class="px-3 py-2.5">Entrega</th>
                <th scope="col" class="px-3 py-2.5"><span class="inline-flex items-center gap-1">Pago <sd-term term="pago" /></span></th>
                <th scope="col" class="px-3 py-2.5"><span class="inline-flex items-center gap-1">Vigencia <sd-term term="vigencia" /></span></th>
                <th scope="col" class="px-3 py-2.5">Insignias</th>
                <th scope="col" class="py-2.5 pl-3 pr-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (q of visible(); track q.quotation_id) {
                @let open = expanded() === q.quotation_id;
                <tr class="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50/60" [class.opacity-55]="q.status === 'discarded' || q.status === 'withdrawn'"
                  [class.bg-success-50/40]="q.status === 'selected'">
                  <th scope="row" class="sticky left-0 z-10 bg-inherit py-3 pl-4 pr-3 text-left font-normal">
                    <div class="flex items-center gap-3">
                      <button type="button" (click)="toggle(q.quotation_id)" [attr.aria-expanded]="open" [attr.aria-label]="(open ? 'Ocultar' : 'Ver') + ' detalle de ' + q.supplier.name"
                        class="grid size-6 shrink-0 place-items-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                        <svg lucideChevronRight size="16" class="transition-transform" [class.rotate-90]="open" aria-hidden="true"></svg>
                      </button>
                      <span class="grid size-8 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600" aria-hidden="true">{{ initials(q.supplier.name) }}</span>
                      <div class="min-w-0">
                        <p class="truncate font-medium text-slate-900">{{ q.supplier.name }}</p>
                        <p class="text-xs text-slate-500">{{ q.supplier.city || 'Sin ciudad' }} · {{ q.submitted_at | relative }}</p>
                      </div>
                    </div>
                  </th>
                  <td class="tabular px-3 py-3 text-right text-base font-semibold" [class]="q.badges.includes('best_price') ? 'text-success-700' : 'text-navy-900'">{{ q.total | money }}</td>
                  <td class="tabular px-3 py-3 text-right text-xs">
                    @if (+q.diff_vs_best > 0) { <span class="font-medium text-danger-600">+{{ q.diff_vs_best | money }}</span><br /><span class="text-slate-400">+{{ q.diff_pct }}%</span> }
                    @else { <span class="text-slate-400">—</span> }
                  </td>
                  <td class="px-3 py-3" [class]="q.badges.includes('fastest') ? 'font-semibold text-primary-700' : 'text-slate-700'">{{ days(q.delivery_days) }}</td>
                  <td class="px-3 py-3 text-slate-700">{{ q.payment_terms }}</td>
                  <td class="px-3 py-3 text-slate-700">{{ q.valid_until | sdDate }}</td>
                  <td class="px-3 py-3">
                    <div class="flex flex-wrap gap-1">
                      @if (q.status === 'selected') { <span class="chip border-success-600/40 bg-success-50 text-success-700"><svg lucideBadgeCheck size="12" aria-hidden="true"></svg> Seleccionada</span> }
                      @if (q.badges.includes('best_price')) { <span class="chip border-emerald-300 text-emerald-700"><svg lucideTrophy size="12" aria-hidden="true"></svg> Mejor precio</span> }
                      @if (q.badges.includes('fastest')) { <span class="chip border-primary-300 text-primary-700"><svg lucideTruck size="12" aria-hidden="true"></svg> Más rápida</span> }
                      @if (q.status === 'discarded') { <span class="chip border-slate-200 bg-slate-50 text-slate-500">Descartada</span> }
                      @if (q.status === 'withdrawn') { <span class="chip border-danger-600/30 bg-danger-50 text-danger-800">No pudo surtir</span> }
                      @if (q.revised_at) { <span class="chip border-primary-200 bg-primary-50 text-primary-700" [title]="'El proveedor corrigió su cotización'">Corregida · {{ q.revised_at | sdDate }}</span> }
                      @if (q.captured; as cap) {
                        <span class="chip border-slate-300 bg-slate-50 text-slate-600" [title]="'Capturada por ' + cap.by">Capturada · {{ cap.source_label }}</span>
                        @if (cap.attachment) {
                          <button type="button" (click)="download(q.quotation_id, cap.attachment.name)" class="chip border-primary-200 text-primary-700 hover:bg-primary-50">
                            <svg lucidePaperclip size="12" aria-hidden="true"></svg> Ver archivo
                          </button>
                        }
                      }
                      @if (!q.badges.length && q.status === 'submitted') { <span class="text-slate-300">—</span> }
                    </div>
                  </td>
                  <td class="py-3 pl-3 pr-4 text-right">
                    @if (rfq.status === 'open' && q.status !== 'withdrawn') {
                      <button type="button" (click)="choose(q)"
                        class="inline-flex h-8 items-center gap-1 rounded-lg bg-primary-50 px-3 text-sm font-medium text-primary-700 hover:bg-primary-100 focus-visible:outline-2 focus-visible:outline-primary-600">
                        Elegir <svg lucideChevronRight size="14" aria-hidden="true"></svg>
                      </button>
                    }
                  </td>
                </tr>
                @if (open) {
                  <tr class="border-b border-slate-100 bg-slate-50/70">
                    <td colspan="8" class="px-4 py-3 pl-[4.75rem]">
                      <table class="w-full text-sm">
                        <caption class="sr-only">Detalle por artículo de {{ q.supplier.name }}</caption>
                        <thead><tr class="text-left text-xs text-slate-500">
                          <th scope="col" class="py-1.5 font-medium">Artículo</th><th scope="col" class="py-1.5 text-right font-medium">Cantidad</th>
                          <th scope="col" class="py-1.5 text-right font-medium">Precio unitario</th><th scope="col" class="py-1.5 text-right font-medium">Importe</th>
                        </tr></thead>
                        <tbody>
                          @for (row of c.rows; track row.item_id) {
                            @let p = row.prices[q.quotation_id];
                            <tr class="border-t border-slate-200/70">
                              <td class="py-1.5 text-slate-800">{{ row.description }}@if (p?.notes) { <span class="block text-xs text-slate-500">{{ p!.notes }}</span> }</td>
                              <td class="tabular py-1.5 text-right text-slate-600">{{ +row.quantity }} {{ row.unit }}</td>
                              <td class="tabular py-1.5 text-right" [class]="p?.is_best ? 'font-medium text-success-700' : 'text-slate-800'">{{ p ? (p.unit_price | money) : '—' }}</td>
                              <td class="tabular py-1.5 text-right text-slate-800">{{ p ? (p.amount | money) : '—' }}</td>
                            </tr>
                          }
                        </tbody>
                      </table>
                      <p class="mt-2 text-xs text-slate-500 tabular">{{ q.subtotal | money }} + IVA {{ +q.tax_rate }}% ({{ q.tax | money }})</p>
                      @if (q.notes) { <p class="mt-2 text-sm text-slate-600">“{{ q.notes }}”</p> }
                    </td>
                  </tr>
                }
              } @empty {
                <tr><td colspan="8" class="px-4 py-10 text-center text-sm text-slate-500">
                  Ninguna propuesta coincide con el filtro.
                  <button type="button" class="ml-1 font-medium text-primary-600 hover:underline" (click)="resetFilters()">Ver todas</button>
                </td></tr>
              }
            </tbody>
          </table>
        </div>

        <!-- Matriz artículo × proveedor -->
        <sd-card title="Comparación por artículo" subtitle="Precio unitario e importe. En verde, el precio más bajo de cada artículo. En rojo, cuánto más cobra cada proveedor." [padded]="false">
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
                          <p class="font-medium" [class]="p.is_best ? 'text-success-800' : 'text-slate-800'">
                            @if (p.is_best) { }{{ p.unit_price | money }}
                          </p>
                          @let d = diff(row.prices, q.quotation_id);
                          @if (d > 0) { <p class="text-xs font-medium text-danger-600">+{{ d | money }}</p> }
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
            <textarea sdInput id="reason" rows="2" maxlength="1000" [(ngModel)]="reason" placeholder="Ej. Entrega antes de la fecha que necesitamos."></textarea>
          </sd-field>
        }
        <ng-container modalActions>
          <button sdButton variant="secondary" type="button" (click)="choosing.set(null)">Cancelar</button>
          <button sdButton type="button" [loading]="busy()" (click)="award()">Confirmar y adjudicar</button>
        </ng-container>
      </sd-modal>

      <app-capture-quote-modal [(open)]="captureOpen" [rfqId]="rfq.id" [supplier]="capturing()" [rows]="c.rows" [late]="!rfq.accepting_quotes" (saved)="res.reload()" />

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
  /** Spec 039: se actualiza con avisos nuevos. */
  private readonly live = onLiveChange(['quotation_', 'request_approved'], () => this.res.reload());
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
  protected readonly initials = initials;
  protected readonly captureOpen = signal(false);
  protected readonly capturing = signal<{ id: number; name: string } | null>(null);
  private readonly captureModal = viewChild.required(CaptureQuoteModal);
  protected pendingLabel(s: string) { return ({ invited: 'No ha abierto la solicitud', viewed: 'La vio, aún no cotiza', declined: 'Dijo que no participa' } as Record<string, string>)[s] ?? s; }
  protected openCapture(p: { id: number; name: string }) {
    this.captureModal().reset();
    this.capturing.set(p);
    this.captureOpen.set(true);
  }
  protected async download(quotationId: number, name: string) {
    const rfq = this.c()?.rfq;
    if (!rfq) return;
    try {
      const blob = await firstValueFrom(this.api.attachment(rfq.id, quotationId));
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement('a'), { href: url, download: name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      this.toast.error(toApiError(e).message);
    }
  }
  private readonly estimated = computed(() => +(this.c()?.summary.estimated_total ?? 0));
  private readonly awardReason = computed(() => {
    const t = this.c()?.rfq.timeline ?? [];
    return [...t].reverse().find((e) => e.status === 'awarded')?.comment ?? null;
  });
  /** Spec 071: quien no pudo surtir no entra al resumen ni a las barras. */
  private readonly competing = computed(() => (this.c()?.quotations ?? []).filter((q) => q.status !== 'withdrawn'));
  protected readonly verdict = computed(() => buildVerdict(this.competing(), this.awardReason()));
  protected readonly bars = computed(() => buildBars(this.competing(), this.estimated()));
  protected readonly estimateLine = computed(() => estimatePct(this.competing(), this.estimated()));
  protected diff(prices: Record<string, { unit_price: string } | null>, id: number) { return diffVsBest(prices, id); }
  protected readonly filter = signal<QuoteFilter>('all');
  protected readonly query = signal('');
  protected readonly expanded = signal<number | null>(null);
  protected readonly counts = computed(() => countByFilter(this.c()?.quotations ?? []));
  protected readonly visible = computed(() => filterQuotes(this.c()?.quotations ?? [], this.filter(), this.query()));
  protected readonly filters = computed(() => {
    const awarded = this.c()?.rfq.status === 'awarded';
    const base: { key: QuoteFilter; label: string; dot: string }[] = [
      { key: 'all', label: 'Todas', dot: 'bg-slate-900' },
      { key: 'best_price', label: 'Mejor precio', dot: 'bg-emerald-500' },
      { key: 'fastest', label: 'Entrega más rápida', dot: 'bg-primary-500' },
    ];
    return awarded
      ? [...base, { key: 'selected' as const, label: 'Seleccionada', dot: 'bg-success-600' }, { key: 'discarded' as const, label: 'Descartadas', dot: 'bg-slate-400' }]
      : base;
  });
  /** Spec 074 · CA-2: solo si la solicitud sigue aprobada y sin orden, y el usuario puede comprar. */
  private readonly auth = inject(AuthStore);
  protected readonly requoteOpen = signal(false);
  protected readonly canRequote = computed(() => {
    const pr = this.c()?.rfq.purchase_request;
    return !!pr && pr.status === 'approved' && !pr.purchase_order_id && this.auth.hasAnyRole('admin', 'buyer');
  });
  protected readonly previousSupplierIds = computed(() => (this.c()?.rfq.suppliers ?? []).map((s) => s.id));
  protected readonly pendingNames = computed(() => (this.c()?.pending_suppliers ?? []).map((p) => p.name).join(', '));

  protected pad(n: number) { return String(n).padStart(2, '0'); }
  protected days(d: number) { return d === 0 ? 'Inmediata' : `${d} ${d === 1 ? 'día' : 'días'}`; }
  protected toggle(id: number) { this.expanded.update((cur) => (cur === id ? null : id)); }
  protected resetFilters() { this.filter.set('all'); this.query.set(''); }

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
