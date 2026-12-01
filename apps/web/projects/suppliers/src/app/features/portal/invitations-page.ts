import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucideHandshake } from '@lucide/angular';
import { SdEmptyState, SdPageHeader, SdSkeleton, SdHelp, SdListToolbar, SdRecordList } from 'ui';
import { InvitationsList } from './invitations-list';
import { PortalApi } from './portal.api';
import { filterByQuery } from '../../core/search';

@Component({
  selector: 'app-invitations-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdHelp, SdPageHeader, SdSkeleton, SdEmptyState, SdListToolbar, SdRecordList, InvitationsList, LucideHandshake],
  template: `
    <sd-page-header title="Empresas" description="Invitaciones recibidas y empresas con las que ya trabajas."><sd-help topic="invitations" /></sd-page-header>

    <sd-list-toolbar [(search)]="query" [count]="items().length ? filtered().length : undefined" countLabel="empresas"
      searchPlaceholder="Nombre de empresa…" searchLabel="Buscar empresas" />

    @if (inv.isLoading() && !inv.hasValue()) {
      <div class="space-y-px overflow-hidden rounded-[var(--radius-card)] border border-slate-200">
        @for (i of [1,2,3]; track i) { <sd-skeleton class="h-[72px] rounded-none" /> }
      </div>
    } @else if (items().length === 0) {
      <sd-empty-state title="Aún no tienes invitaciones" description="Completa tu perfil: las empresas te encuentran en el directorio de Sonder por tus categorías.">
        <svg emptyIcon lucideHandshake size="22"></svg>
      </sd-empty-state>
    } @else if (filtered().length === 0) {
      <sd-empty-state title="Sin resultados" [description]="'Ninguna empresa coincide con «' + query() + '».'">
        <svg emptyIcon lucideHandshake size="22"></svg>
        <button emptyAction class="mt-4 text-sm font-medium text-primary-700 hover:underline" type="button" (click)="query.set('')">Limpiar búsqueda</button>
      </sd-empty-state>
    } @else {
      <sd-record-list>
        <app-invitations-list [items]="filtered()" (changed)="inv.reload()" />
      </sd-record-list>
    }
  `,
})
export class InvitationsPage {
  private readonly api = inject(PortalApi);
  protected readonly inv = rxResource({ stream: () => this.api.invitations() });
  protected readonly items = computed(() => this.inv.value()?.data ?? []);
  protected readonly query = signal('');
  protected readonly filtered = computed(() =>
    filterByQuery(this.items(), this.query(), (i) => [i.company.name]),
  );
}
