import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { LucideArrowRight, LucideCheck, LucideDynamicIcon, LucideCircleCheck, LucideClock, LucideInbox, LucidePackage, LucideTrophy } from '@lucide/angular';
import { AuthStore, RelativePipe, SdCard, SdEmptyState, SdHelp, SdPageHeader, SdSkeleton, SdStat, onLiveChange } from 'ui';
import { PortalApi, SupplierDashboard } from '../portal/portal.api';
import { attentionView, setupCount, winRateText } from './attention';

const SETUP_STEPS: { key: keyof SupplierDashboard['setup']; title: string; hint: string; link: string }[] = [
  { key: 'profile', title: 'Completa tu perfil', hint: 'Dirección y a qué te dedicas.', link: '/perfil' },
  { key: 'categories', title: 'Elige tus categorías', hint: 'Para que te encuentren.', link: '/perfil' },
  { key: 'first_invitation', title: 'Acepta tu primera invitación', hint: 'De una empresa cliente.', link: '/clientes?vista=invitaciones' },
  { key: 'first_quotation', title: 'Envía tu primera cotización', hint: 'Responde una solicitud.', link: '/rfqs' },
];

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdHelp, RouterLink, RelativePipe, SdPageHeader, SdStat, SdCard, SdSkeleton, SdEmptyState, LucideArrowRight, LucideCheck, LucideCircleCheck, LucideDynamicIcon],
  template: `
    <sd-page-header [title]="'Hola, ' + firstName()" [description]="auth.user()?.supplier?.name ?? ''"><sd-help topic="home" /></sd-page-header>

    @if (dash.isLoading() && !dash.hasValue()) {
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">@for (i of [1,2,3,4]; track i) { <sd-skeleton class="h-28 rounded-xl" /> }</div>
    } @else if (data(); as d) {
      @if (!setupDone(d.setup) && !hideSetup()) {
        <section aria-labelledby="setup-title" class="mb-6 rounded-[var(--radius-card)] border border-primary-200 bg-white p-5">
          <div class="flex items-start justify-between gap-4">
            <div>
              <h2 id="setup-title" class="text-base font-semibold text-navy-900">Primeros pasos</h2>
              <p class="mt-0.5 text-sm text-slate-500">Deja lista tu cuenta para cotizar. {{ count(d.setup) }} de 4 listos.</p>
            </div>
            <button type="button" (click)="dismissSetup()" class="text-sm text-slate-500 hover:text-slate-800">Ocultar</button>
          </div>
          <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            <div class="h-full rounded-full bg-primary-600 transition-all" [style.width.%]="count(d.setup) * 25"></div>
          </div>
          <ol class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            @for (s of steps; track s.key; let i = $index) {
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
        <sd-stat label="Por cotizar" [value]="d.stats.to_quote" [icon]="icons.inbox" tone="blue" />
        <sd-stat label="Cierran en 48 h" [value]="d.stats.closing_48h" [icon]="icons.clock" [tone]="d.stats.closing_48h > 0 ? 'amber' : 'blue'" />
        <sd-stat label="Órdenes por entregar" [value]="d.stats.orders_to_deliver" [icon]="icons.package" tone="violet" />
        <sd-stat [label]="d.stats.win_rate === null ? 'Ganadas en 90 días' : 'Ganadas en 90 días · ' + rate(d) + ' de éxito'" [value]="d.stats.won_90d" [icon]="icons.trophy" tone="green" />
      </div>

      <section class="mt-8" aria-labelledby="attention">
        <div class="mb-4 flex items-center justify-between">
          <h2 id="attention" class="text-lg font-semibold text-navy-900">Requiere tu atención</h2>
          <a routerLink="/rfqs" class="inline-flex items-center gap-1 text-sm font-medium text-primary-600 hover:text-primary-700">
            Ver cotizaciones <svg lucideArrowRight size="16" aria-hidden="true"></svg>
          </a>
        </div>
        @if (d.attention.length === 0) {
          <sd-card><sd-empty-state title="Todo al día" description="No tienes cotizaciones, invitaciones ni órdenes pendientes.">
            <svg emptyIcon lucideCircleCheck size="22"></svg>
          </sd-empty-state></sd-card>
        } @else {
          <ul class="overflow-hidden rounded-[var(--radius-card)] border border-slate-200 bg-white">
            @for (a of d.attention; track a.kind + a.id) {
              @let v = view(a);
              <li class="border-t border-slate-100 first:border-t-0">
                <a [routerLink]="a.link" class="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-slate-50">
                  <span class="grid size-9 shrink-0 place-items-center rounded-full" [class]="v.urgent ? 'bg-warning-50 text-warning-800' : 'bg-primary-50 text-primary-700'" aria-hidden="true">
                    <svg [lucideIcon]="v.icon" size="18"></svg>
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block text-xs font-semibold uppercase tracking-wide text-slate-500">{{ v.label }} · {{ a.company }}</span>
                    <span class="block truncate text-sm font-medium text-navy-900">{{ a.title }}</span>
                    @if (a.due_at) {
                      <span class="mt-0.5 block text-xs" [class]="v.urgent ? 'font-medium text-orange-600' : 'text-slate-500'">Cierra {{ a.due_at | relative }}</span>
                    }
                  </span>
                  <span class="shrink-0 text-sm font-medium text-primary-600">{{ v.action }}</span>
                </a>
              </li>
            }
          </ul>
        }
      </section>
    }
  `,
})
export class Home {
  protected readonly auth = inject(AuthStore);
  private readonly api = inject(PortalApi);
  protected readonly dash = rxResource({ stream: () => this.api.dashboard() });
  /** Spec 039: se actualiza con avisos nuevos. */
  private readonly live = onLiveChange(['rfq_', 'quotation_', 'order_'], () => this.dash.reload());
  protected readonly data = computed(() => this.dash.value()?.data);
  protected readonly firstName = computed(() => this.auth.user()?.name.split(' ')[0] ?? '');
  protected readonly icons = { inbox: LucideInbox, clock: LucideClock, package: LucidePackage, trophy: LucideTrophy };
  protected readonly steps = SETUP_STEPS;
  protected readonly view = attentionView;
  protected readonly count = setupCount;
  protected rate(d: SupplierDashboard) { return winRateText(d.stats); }
  protected setupDone(s: SupplierDashboard['setup']) { return setupCount(s) === 4; }

  private readonly setupKey = computed(() => `sonder.supplier-setup-hidden.${this.auth.user()?.supplier?.id ?? 0}`);
  protected readonly hideSetup = signal(false);
  protected dismissSetup() { try { localStorage.setItem(this.setupKey(), '1'); } catch { /* sin almacenamiento */ } this.hideSetup.set(true); }
  private readonly _setupInit = effect(() => { try { this.hideSetup.set(localStorage.getItem(this.setupKey()) === '1'); } catch { this.hideSetup.set(false); } });
}
