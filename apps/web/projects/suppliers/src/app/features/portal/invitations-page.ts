import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucideHandshake } from '@lucide/angular';
import { SdEmptyState, SdPageHeader, SdSkeleton, SdHelp, SdListToolbar, SdRecordList, SdSegmented } from 'ui';
import { DiscoverCompanies } from './discover-companies';
import { InvitationsList } from './invitations-list';
import { PortalApi } from './portal.api';
import { SentRequests } from './sent-requests';
import { filterByQuery } from '../../core/search';

type Tab = 'clients' | 'invitations' | 'discover' | 'sent';

/** Empresas: clientes, invitaciones recibidas y (spec 028) descubrir empresas y solicitudes enviadas. */
@Component({
  selector: 'app-invitations-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdHelp, SdPageHeader, SdSkeleton, SdEmptyState, SdListToolbar, SdRecordList, SdSegmented, InvitationsList, DiscoverCompanies, SentRequests, LucideHandshake],
  template: `
    <sd-page-header title="Empresas" description="Tus clientes, las invitaciones que recibes y las empresas a las que puedes pedir conexión."><sd-help topic="invitations" /></sd-page-header>

    <sd-segmented class="mb-5" [options]="tabs()" [(value)]="tab" />

    @switch (tab()) {
      @case ('discover') { <app-discover-companies (sent)="sent.reload(); inv.reload()" /> }
      @case ('sent') { <app-sent-requests (discover)="tab.set('discover')" (changed)="inv.reload(); sent.reload()" /> }
      @default {
        <sd-list-toolbar [(search)]="query" [count]="shown().length ? filtered().length : undefined" countLabel="empresas"
          searchPlaceholder="Nombre de empresa…" searchLabel="Buscar empresas" />

        @if (inv.isLoading() && !inv.hasValue()) {
          <div class="space-y-px overflow-hidden rounded-[var(--radius-card)] border border-slate-200">
            @for (i of [1,2,3]; track i) { <sd-skeleton class="h-[72px] rounded-none" /> }
          </div>
        } @else if (shown().length === 0) {
          @if (tab() === 'clients') {
            <sd-empty-state title="Aún no trabajas con ninguna empresa" description="Acepta una invitación o pide conexión a una empresa desde la pestaña Descubrir.">
              <svg emptyIcon lucideHandshake size="22"></svg>
              <button emptyAction class="mt-4 text-sm font-medium text-primary-700 hover:underline" type="button" (click)="tab.set('discover')">Descubrir empresas</button>
            </sd-empty-state>
          } @else {
            <sd-empty-state title="No tienes invitaciones" description="Cuando una empresa te invite a ser su proveedor, aparecerá aquí.">
              <svg emptyIcon lucideHandshake size="22"></svg>
            </sd-empty-state>
          }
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
      }
    }
  `,
})
export class InvitationsPage {
  private readonly api = inject(PortalApi);
  protected readonly inv = rxResource({ stream: () => this.api.invitations() });
  protected readonly sent = rxResource({ stream: () => this.api.sentRequests() });
  protected readonly tab = signal<Tab>('clients');
  protected readonly items = computed(() => this.inv.value()?.data ?? []);
  protected readonly clients = computed(() => this.items().filter((i) => i.status === 'active' || i.status === 'removed'));
  protected readonly invitations = computed(() => this.items().filter((i) => i.status === 'invited' || i.status === 'rejected'));
  protected readonly shown = computed(() => (this.tab() === 'invitations' ? this.invitations() : this.clients()));
  protected readonly tabs = computed(() => [
    { value: 'clients', label: 'Mis clientes', count: this.clients().length },
    { value: 'invitations', label: 'Invitaciones', count: this.items().filter((i) => i.status === 'invited').length || undefined },
    { value: 'discover', label: 'Descubrir' },
    { value: 'sent', label: 'Enviadas', count: (this.sent.value()?.data ?? []).filter((r) => r.status === 'pending').length || undefined },
  ]);
  protected readonly query = signal('');
  protected readonly filtered = computed(() => filterByQuery(this.shown(), this.query(), (i) => [i.company.name]));
}
