import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { LucideCircleCheck, LucideClock, LucideScale, LucideWallet, LucideArrowRight } from '@lucide/angular';
import { AuthStore, MoneyPipe, SdCard, SdEmptyState, SdPageHeader, SdSkeleton, SdStat, SdHelp } from 'ui';
import { ApprovalCard } from '../requests/approval-card';
import { DecisionController } from '../requests/decision';
import { RejectModal } from '../requests/reject-modal';
import { RequestsApi } from '../requests/requests.api';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DecisionController],
  imports: [SdHelp, RouterLink, SdPageHeader, SdStat, SdCard, SdSkeleton, SdEmptyState, ApprovalCard, RejectModal, MoneyPipe,
    LucideArrowRight, LucideCircleCheck],
  template: `
    <sd-page-header [title]="'Hola, ' + firstName()" [description]="today"><sd-help topic="home" /></sd-page-header>

    @if (dash.isLoading() && !dash.hasValue()) {
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">@for (i of [1,2,3,4]; track i) { <sd-skeleton class="h-28 rounded-xl" /> }</div>
    } @else if (data(); as d) {
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <sd-stat label="Por aprobar" [value]="d.requests.pending" [icon]="icons.clock" tone="amber" />
        <sd-stat label="Valor pendiente" [value]="d.requests.pending_amount | money" [icon]="icons.wallet" tone="violet" />
        <sd-stat label="Listas para cotizar" [value]="d.requests.approved" [icon]="icons.check" tone="green" />
        <sd-stat label="En cotización" [value]="d.requests.in_sourcing" [icon]="icons.scale" tone="blue" />
      </div>

      @if (auth.hasAnyRole('admin')) {
        <section class="mt-8" aria-labelledby="attention">
          <div class="mb-4 flex items-center justify-between">
            <h2 id="attention" class="text-lg font-semibold text-navy-900">Requiere tu atención</h2>
            <a routerLink="/aprobaciones" class="inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:text-primary-700">
              Ver todas <svg lucideArrowRight size="16" aria-hidden="true"></svg>
            </a>
          </div>
          @if (d.attention.length === 0) {
            <sd-card><sd-empty-state title="Todo al día" description="No tienes solicitudes por aprobar.">
              <svg emptyIcon lucideCircleCheck size="22"></svg>
            </sd-empty-state></sd-card>
          } @else {
            <div class="space-y-4">@for (r of d.attention; track r.id) { <app-approval-card [request]="r" (decided)="dash.reload()" /> }</div>
          }
        </section>
      }
    }
    <app-reject-modal (rejected)="dash.reload()" />
  `,
})
export class Home {
  protected readonly auth = inject(AuthStore);
  private readonly api = inject(RequestsApi);
  protected readonly dash = rxResource({ stream: () => this.api.dashboard() });
  protected readonly data = computed(() => this.dash.value()?.data);
  protected readonly firstName = computed(() => this.auth.user()?.name.split(' ')[0] ?? '');
  protected readonly today = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  protected readonly icons = { clock: LucideClock, wallet: LucideWallet, check: LucideCircleCheck, scale: LucideScale };
}
