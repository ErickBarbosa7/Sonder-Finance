import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { LucideInbox, LucidePackage, LucideTrophy } from '@lucide/angular';
import { MoneyPipe, SdButton, SdCard, SdDatePipe, SdDetailFrame, SdEmptyState, SdRecordList, SdRecordRow, SdSkeleton, SdStat, SdStatusBadge } from 'ui';
import { STATE_CLASS, supplierRfqState } from '../rfqs/rfqs.api';
import { PortalApi } from './portal.api';

/** Spec 024 · CA-2, CA-3: cómo va la relación con un cliente y acceso directo a sus solicitudes y órdenes. */
@Component({
  selector: 'app-client-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SdButton, SdCard, SdDetailFrame, SdEmptyState, SdRecordList, SdRecordRow, SdSkeleton, SdStat, SdStatusBadge, MoneyPipe, SdDatePipe, LucideInbox, LucidePackage],
  template: `
    <sd-detail-frame backLabel="Clientes" backPath="/clientes">
      <ng-container detailHeading>
        @if (res.isLoading() && !res.hasValue()) {
          <sd-skeleton class="h-7 w-72" />
        } @else if (c(); as c) {
          <h1 class="text-2xl font-semibold tracking-tight text-navy-900">{{ c.company.name }}</h1>
          <p class="mt-1 text-sm text-slate-500">
            @if (c.company.city) { {{ c.company.city }} · }
            @if (c.link_status === 'active') { Cliente desde el {{ c.since | sdDate }} }
            @else { Ya no trabajan juntos. Tu historial se conserva. }
          </p>
        }
      </ng-container>

      @if (res.isLoading() && !res.hasValue()) {
        <sd-skeleton class="h-64 rounded-xl" />
      } @else if (res.error()) {
        <sd-card><sd-empty-state title="No encontramos este cliente" description="Solo puedes ver empresas con las que tienes relación.">
          <a sdButton variant="secondary" routerLink="/clientes">Volver a Clientes</a>
        </sd-empty-state></sd-card>
      } @else if (c(); as c) {
        <div class="grid gap-4 sm:grid-cols-3">
          <sd-stat label="Solicitudes recibidas" [value]="c.stats.rfqs_received" [icon]="icons.inbox" tone="blue" />
          <sd-stat label="Cotizaciones ganadas" [value]="c.stats.quotations_won" [icon]="icons.trophy" tone="green" />
          <sd-stat label="Órdenes en curso" [value]="c.stats.orders_open" [icon]="icons.package" tone="violet" />
        </div>

        <section class="mt-8" aria-labelledby="rfqs-title">
          <h2 id="rfqs-title" class="mb-3 text-lg font-semibold text-navy-900">Solicitudes de cotización</h2>
          @if (c.rfqs.length === 0) {
            <sd-card><sd-empty-state title="Sin solicitudes" description="Esta empresa aún no te ha pedido cotización."><svg emptyIcon lucideInbox size="22"></svg></sd-empty-state></sd-card>
          } @else {
            <sd-record-list>
              @for (r of c.rfqs; track r.id) {
                <sd-record-row [link]="['/rfqs', r.id]" [icon]="icons.inbox" [eyebrow]="r.folio" [title]="r.title"
                  [meta]="r.accepting_quotes ? 'Cierra el ' + (r.due_at | sdDate) : 'Cerró el ' + (r.due_at | sdDate)">
                  <div rowTrailing class="flex items-center gap-2">
                    @if (r.quotation) { <span class="tabular text-sm font-semibold text-navy-900">{{ r.quotation.total | money }}</span> }
                    <span [class]="'rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ' + cls(r)">{{ state(r).label }}</span>
                  </div>
                </sd-record-row>
              }
            </sd-record-list>
          }
        </section>

        <section class="mt-8" aria-labelledby="orders-title">
          <h2 id="orders-title" class="mb-3 text-lg font-semibold text-navy-900">Órdenes de compra</h2>
          @if (c.orders.length === 0) {
            <sd-card><sd-empty-state title="Sin órdenes" description="Cuando esta empresa te elija, su orden aparecerá aquí."><svg emptyIcon lucidePackage size="22"></svg></sd-empty-state></sd-card>
          } @else {
            <sd-record-list>
              @for (o of c.orders; track o.id) {
                <sd-record-row [link]="['/ordenes', o.id]" [icon]="icons.package" [eyebrow]="o.folio" [title]="o.title" [meta]="'Recibida el ' + (o.created_at | sdDate)">
                  <div rowTrailing class="flex items-center gap-2">
                    <span class="tabular text-sm font-semibold text-navy-900">{{ o.total | money }}</span>
                    <sd-status-badge kind="order" [status]="o.status" />
                  </div>
                </sd-record-row>
              }
            </sd-record-list>
          }
        </section>
      }
    </sd-detail-frame>
  `,
})
export class ClientPage {
  readonly id = input.required<string>();
  private readonly api = inject(PortalApi);
  protected readonly icons = { inbox: LucideInbox, package: LucidePackage, trophy: LucideTrophy };
  protected readonly res = rxResource({ params: () => Number(this.id()), stream: ({ params }) => this.api.client(params) });
  protected readonly c = computed(() => this.res.value()?.data);

  protected state(r: NonNullable<ReturnType<ClientPage['c']>>['rfqs'][number]) { return supplierRfqState(r); }
  protected cls(r: NonNullable<ReturnType<ClientPage['c']>>['rfqs'][number]) { return STATE_CLASS[supplierRfqState(r).tone]; }
}
