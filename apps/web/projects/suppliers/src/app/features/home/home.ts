import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { LucideHandshake, LucideMailOpen, LucideInbox, LucideArrowRight } from '@lucide/angular';
import { AuthStore, SdCard, SdEmptyState, SdPageHeader, SdSkeleton, SdStat, SdHelp } from 'ui';
import { InvitationsList } from '../portal/invitations-list';
import { PortalApi } from '../portal/portal.api';
import { SupplierRfqsApi, supplierRfqState } from '../rfqs/rfqs.api';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdHelp, RouterLink, SdPageHeader, SdStat, SdCard, SdSkeleton, SdEmptyState, InvitationsList, LucideInbox, LucideArrowRight],
  template: `
    <sd-page-header [title]="'Hola, ' + firstName()" [description]="auth.user()?.supplier?.name ?? ''"><sd-help topic="home" /></sd-page-header>

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      @if (dash.value(); as d) {
        <sd-stat label="Invitaciones por responder" [value]="d.data.invitations_pending" [icon]="icons.mail" tone="amber" />
        <sd-stat label="Empresas cliente" [value]="d.data.clients" [icon]="icons.handshake" tone="green" />
        <sd-stat label="Solicitudes por cotizar" [value]="toQuote()" [icon]="icons.inbox" tone="blue" />
      } @else {
        @for (i of [1,2,3]; track i) { <sd-skeleton class="h-28 rounded-xl" /> }
      }
    </div>

    <section class="mt-8" aria-labelledby="inv-title">
      <div class="mb-4 flex items-center justify-between">
        <h2 id="inv-title" class="text-lg font-semibold text-navy-900">Invitaciones de empresas</h2>
        <a routerLink="/invitaciones" class="inline-flex items-center gap-1 text-sm font-medium text-primary-600">Ver todas <svg lucideArrowRight size="16"></svg></a>
      </div>
      <sd-card [padded]="false">
        @if (pending().length === 0) {
          <sd-empty-state title="Sin invitaciones nuevas" description="Cuando una empresa te invite a ser su proveedor, aparecerá aquí.">
            <svg emptyIcon lucideInbox size="22"></svg>
          </sd-empty-state>
        } @else {
          <app-invitations-list [items]="pending()" (changed)="reload()" />
        }
      </sd-card>
    </section>
  `,
})
export class Home {
  protected readonly auth = inject(AuthStore);
  private readonly api = inject(PortalApi);
  private readonly rfqApi = inject(SupplierRfqsApi);
  protected readonly dash = rxResource({ stream: () => this.api.dashboard() });
  protected readonly inv = rxResource({ stream: () => this.api.invitations() });
  private readonly rfqs = rxResource({ stream: () => this.rfqApi.list() });
  protected readonly toQuote = computed(() => (this.rfqs.value()?.data ?? []).filter((r) => supplierRfqState(r).tone === 'action').length);
  protected readonly pending = computed(() => (this.inv.value()?.data ?? []).filter((i) => i.status === 'invited'));
  protected readonly firstName = computed(() => this.auth.user()?.name.split(' ')[0] ?? '');
  protected readonly icons = { mail: LucideMailOpen, handshake: LucideHandshake, inbox: LucideInbox };

  protected reload() { this.dash.reload(); this.inv.reload(); }
}
