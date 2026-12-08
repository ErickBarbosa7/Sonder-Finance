import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { LucideCircleCheck, LucideClock, LucideScale, LucideWallet, LucideArrowRight, LucideCheck, LucideTruck, LucidePackage, LucideActivity } from '@lucide/angular';
import { AuthStore, MoneyPipe, RelativePipe, SdCard, SdEmptyState, SdPageHeader, SdSkeleton, SdStat, SdHelp, onLiveChange } from 'ui';
import { ApprovalCard } from '../requests/approval-card';
import { DecisionController } from '../requests/decision';
import { RejectModal } from '../requests/reject-modal';
import { RequestsApi, Dashboard } from '../requests/requests.api';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DecisionController],
  imports: [SdHelp, RouterLink, SdPageHeader, SdStat, SdCard, SdSkeleton, SdEmptyState, ApprovalCard, RejectModal, MoneyPipe, RelativePipe,
    LucideArrowRight, LucideCircleCheck, LucideCheck, LucideScale, LucidePackage, LucideActivity],
  template: `
    <sd-page-header [title]="'Hola, ' + firstName()" [description]="today"><sd-help topic="home" /></sd-page-header>

    @if (dash.isLoading() && !dash.hasValue()) {
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">@for (i of [1,2,3,4]; track i) { <sd-skeleton class="h-28 rounded-xl" /> }</div>
    } @else if (data(); as d) {
      <!-- Primeros pasos (spec 019 · CA-5) -->
      @if (d.setup && !setupDone(d.setup) && !hideSetup()) {
        <section aria-labelledby="setup-title" class="mb-6 rounded-[var(--radius-card)] border border-primary-200 bg-white p-5">
          <div class="flex items-start justify-between gap-4">
            <div>
              <h2 id="setup-title" class="text-base font-semibold text-navy-900">Primeros pasos</h2>
              <p class="mt-0.5 text-sm text-slate-500">Deja lista tu empresa para hacer su primera compra. {{ setupCount(d.setup) }} de 4 listos.</p>
            </div>
            <button type="button" (click)="dismissSetup()" class="text-sm text-slate-500 hover:text-slate-800">Ocultar</button>
          </div>
          <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            <div class="h-full rounded-full bg-primary-600 transition-all" [style.width.%]="setupCount(d.setup) * 25"></div>
          </div>
          <ol class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            @for (s of setupSteps; track s.key; let i = $index) {
              @let done = d.setup[s.key];
              <li>
                <a [routerLink]="s.link" class="flex h-full gap-3 rounded-xl border p-3.5 transition-colors"
                  [class]="done ? 'border-success-600/30 bg-success-50/60' : 'border-slate-200 hover:border-primary-300 hover:bg-primary-50/40'">
                  <span class="grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold"
                    [class]="done ? 'bg-success-600 text-white' : 'bg-slate-100 text-slate-700'" aria-hidden="true">
                    @if (done) { <svg lucideCheck size="14"></svg> } @else { {{ i + 1 }} }
                  </span>
                  <span>
                    <span class="block text-sm font-medium" [class]="done ? 'text-slate-500 line-through' : 'text-navy-900'">{{ s.title }}</span>
                    <span class="mt-0.5 block text-xs text-slate-500">{{ done ? 'Listo' : s.hint }}</span>
                  </span>
                </a>
              </li>
            }
          </ol>
        </section>
      }

      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <sd-stat label="Por aprobar" [value]="d.requests.pending" [icon]="icons.clock" tone="amber" />
        @if (d.sourcing && d.orders) {
          <!-- Spec 077 · CA-1 -->
          <sd-stat label="Cotizaciones abiertas" [value]="d.sourcing.open" [icon]="icons.scale" tone="blue" />
          <sd-stat label="Órdenes en curso" [value]="d.orders.in_progress" [icon]="icons.truck" tone="green" />
          <sd-stat label="Gasto del mes" [value]="d.orders.month_spend | money" [icon]="icons.wallet" tone="violet" />
        } @else {
          <sd-stat label="Valor pendiente" [value]="d.requests.pending_amount | money" [icon]="icons.wallet" tone="violet" />
          <sd-stat label="Listas para cotizar" [value]="d.requests.approved" [icon]="icons.check" tone="green" />
          <sd-stat label="En cotización" [value]="d.requests.in_sourcing" [icon]="icons.scale" tone="blue" />
        }
      </div>

      @if (showAttention(d)) {
        <section class="mt-8" aria-labelledby="attention">
          <h2 id="attention" class="mb-4 text-lg font-semibold text-navy-900">Requiere tu atención</h2>
          @if (attentionEmpty(d)) {
            <sd-card><sd-empty-state title="Todo al día" description="No hay nada pendiente por ahora.">
              <svg emptyIcon lucideCircleCheck size="22"></svg>
            </sd-empty-state></sd-card>
          } @else {
            <div class="space-y-6">
              <!-- Spec 077 · CA-2: la acción principal va primero y con el acento más fuerte. -->
              @if (d.sourcing?.to_compare?.length) {
                <div>
                  <div class="mb-2 flex items-center justify-between">
                    <h3 class="text-sm font-semibold text-slate-700">Cotizaciones para comparar</h3>
                    <a routerLink="/cotizaciones" class="inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:text-primary-700">Ver todas <svg lucideArrowRight size="16" aria-hidden="true"></svg></a>
                  </div>
                  <ul class="space-y-2">
                    @for (r of d.sourcing!.to_compare; track r.id) {
                      <li class="flex flex-wrap items-center gap-3 rounded-[var(--radius-card)] border border-primary-200 bg-primary-50/40 p-4">
                        <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-600 text-white" aria-hidden="true"><svg lucideScale size="18"></svg></span>
                        <span class="min-w-0 flex-1">
                          <span class="block truncate text-sm font-medium text-navy-900">{{ r.title }}</span>
                          <span class="block text-xs text-slate-500">{{ r.folio }} · {{ r.quotations }} {{ r.quotations === 1 ? 'cotización recibida' : 'cotizaciones recibidas' }}</span>
                        </span>
                        <a [routerLink]="['/cotizaciones', r.id]" class="inline-flex items-center gap-1 rounded-lg bg-primary-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-700">Comparar <svg lucideArrowRight size="16" aria-hidden="true"></svg></a>
                      </li>
                    }
                  </ul>
                </div>
              }

              @if (d.attention.length) {
                <div>
                  <div class="mb-2 flex items-center justify-between">
                    <h3 class="text-sm font-semibold text-slate-700">Solicitudes por aprobar</h3>
                    <a routerLink="/aprobaciones" class="inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:text-primary-700">Ver todas <svg lucideArrowRight size="16" aria-hidden="true"></svg></a>
                  </div>
                  <div class="space-y-4">@for (r of d.attention; track r.id) { <app-approval-card [request]="r" (decided)="dash.reload()" /> }</div>
                </div>
              }

              @if (d.orders?.to_receive?.length) {
                <!-- Spec 077 · CA-4 -->
                <div>
                  <div class="mb-2 flex items-center justify-between">
                    <h3 class="text-sm font-semibold text-slate-700">Entregas por recibir</h3>
                    <a routerLink="/recepciones" class="inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:text-primary-700">Ver todas <svg lucideArrowRight size="16" aria-hidden="true"></svg></a>
                  </div>
                  <ul class="space-y-2">
                    @for (o of d.orders!.to_receive; track o.id) {
                      <li class="flex flex-wrap items-center gap-3 rounded-[var(--radius-card)] border border-slate-200 bg-white p-4">
                        <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-700" aria-hidden="true"><svg lucidePackage size="18"></svg></span>
                        <span class="min-w-0 flex-1">
                          <span class="block truncate text-sm font-medium text-navy-900">{{ o.folio }} · {{ o.supplier }}</span>
                          <span class="block text-xs text-slate-500">{{ o.total | money }}</span>
                        </span>
                        <a [routerLink]="['/ordenes', o.id]" class="inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:text-primary-700">Registrar recepción <svg lucideArrowRight size="16" aria-hidden="true"></svg></a>
                      </li>
                    }
                  </ul>
                </div>
              }
            </div>
          }
        </section>
      }

      <!-- Spec 077 · CA-5 -->
      <section class="mt-8" aria-labelledby="activity">
        <div class="mb-4 flex items-center justify-between">
          <h2 id="activity" class="text-lg font-semibold text-navy-900">Actividad reciente</h2>
          <a routerLink="/notificaciones" class="inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:text-primary-700">Ver todo <svg lucideArrowRight size="16" aria-hidden="true"></svg></a>
        </div>
        @if (d.activity.length === 0) {
          <sd-card><sd-empty-state title="Aún no hay movimientos" description="Aquí verás lo que pase con tus solicitudes, cotizaciones y órdenes.">
            <svg emptyIcon lucideActivity size="22"></svg>
          </sd-empty-state></sd-card>
        } @else {
          <sd-card>
            <ul class="divide-y divide-slate-100">
              @for (a of d.activity; track a.id) {
                <li>
                  <a [routerLink]="a.path ?? '/notificaciones'" class="flex items-start justify-between gap-4 px-1 py-3 hover:bg-slate-50">
                    <span class="min-w-0">
                      <span class="block text-sm font-medium text-navy-900">{{ a.title }}</span>
                      @if (a.body) { <span class="block truncate text-xs text-slate-500">{{ a.body }}</span> }
                    </span>
                    <span class="shrink-0 text-xs text-slate-400">{{ a.at | relative }}</span>
                  </a>
                </li>
              }
            </ul>
          </sd-card>
        }
      </section>
    }
    <app-reject-modal (rejected)="dash.reload()" />
  `,
})
export class Home {
  protected readonly auth = inject(AuthStore);
  private readonly api = inject(RequestsApi);
  protected readonly dash = rxResource({ stream: () => this.api.dashboard() });
  /** Spec 039: se actualiza con avisos nuevos. */
  private readonly live = onLiveChange(['request_', 'quotation_', 'order_'], () => this.dash.reload());
  protected readonly data = computed(() => this.dash.value()?.data);
  protected readonly firstName = computed(() => this.auth.user()?.name.split(' ')[0] ?? '');
  protected readonly today = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  protected readonly setupSteps: { key: 'departments' | 'team' | 'suppliers' | 'first_request'; title: string; hint: string; link: string }[] = [
    { key: 'departments', title: 'Crea tus departamentos', hint: 'Las áreas de tu empresa.', link: '/departamentos' },
    { key: 'team', title: 'Invita a tu equipo', hint: 'Compras y quienes piden cosas.', link: '/usuarios' },
    { key: 'suppliers', title: 'Agrega a tus proveedores', hint: 'Los que ya conoces o del directorio.', link: '/proveedores' },
    { key: 'first_request', title: 'Crea tu primera solicitud', hint: 'Lo que necesitas comprar.', link: '/solicitudes/nueva' },
  ];
  private readonly setupKey = computed(() => `sonder.setup-hidden.${this.auth.company()?.id ?? 0}`);
  protected readonly hideSetup = signal(false);
  protected setupCount(s: NonNullable<Dashboard['setup']>) { return Object.values(s).filter(Boolean).length; }
  protected setupDone(s: NonNullable<Dashboard['setup']>) { return this.setupCount(s) === 4; }
  protected dismissSetup() { localStorage.setItem(this.setupKey(), '1'); this.hideSetup.set(true); }
  /** Spec 077: la sección aparece para quien decide, cotiza o recibe. */
  protected showAttention(d: Dashboard) { return this.auth.hasAnyRole('admin') || d.sourcing !== null; }
  protected attentionEmpty(d: Dashboard) {
    return d.attention.length === 0 && !d.sourcing?.to_compare.length && !d.orders?.to_receive.length;
  }
  private readonly _setupInit = effect(() => this.hideSetup.set(localStorage.getItem(this.setupKey()) === '1'));
  protected readonly icons = { clock: LucideClock, wallet: LucideWallet, check: LucideCircleCheck, scale: LucideScale, truck: LucideTruck };
}
