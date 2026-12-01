import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucideHandshake } from '@lucide/angular';
import { SdCard, SdEmptyState, SdPageHeader, SdSkeleton, SdHelp } from 'ui';
import { InvitationsList } from './invitations-list';
import { PortalApi } from './portal.api';

@Component({
  selector: 'app-invitations-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdHelp, SdPageHeader, SdCard, SdSkeleton, SdEmptyState, InvitationsList, LucideHandshake],
  template: `
    <sd-page-header title="Empresas" description="Invitaciones recibidas y empresas con las que ya trabajas."><sd-help topic="invitations" /></sd-page-header>
    <sd-card [padded]="false">
      @if (inv.isLoading() && !inv.hasValue()) {
        <div class="space-y-3 p-5">@for (i of [1,2,3]; track i) { <sd-skeleton class="h-12" /> }</div>
      } @else if ((inv.value()?.data ?? []).length === 0) {
        <sd-empty-state title="Aún no tienes invitaciones" description="Completa tu perfil: las empresas te encuentran en el directorio de Sonder por tus categorías.">
          <svg emptyIcon lucideHandshake size="22"></svg>
        </sd-empty-state>
      } @else {
        <app-invitations-list [items]="inv.value()!.data" (changed)="inv.reload()" />
      }
    </sd-card>
  `,
})
export class InvitationsPage {
  private readonly api = inject(PortalApi);
  protected readonly inv = rxResource({ stream: () => this.api.invitations() });
}
