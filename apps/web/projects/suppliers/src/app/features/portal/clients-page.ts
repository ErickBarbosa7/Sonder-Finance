import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LucideHandshake } from '@lucide/angular';
import { SdEmptyState, SdPageHeader, SdSkeleton, SdHelp, SdListToolbar, SdRecordList, SdSegmented } from 'ui';
import { CLIENT_TABS, ClientTab, clientTabOf, isClientTab } from './clients';
import { DiscoverCompanies } from './discover-companies';
import { InvitationsList } from './invitations-list';
import { PortalApi } from './portal.api';
import { SentRequests } from './sent-requests';
import { filterByQuery } from '../../core/search';

/** Clientes (spec 024): activos, invitaciones y anteriores, más descubrir empresas y solicitudes enviadas (028). */
@Component({
  selector: 'app-clients-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdHelp, SdPageHeader, SdSkeleton, SdEmptyState, SdListToolbar, SdRecordList, SdSegmented, InvitationsList, DiscoverCompanies, SentRequests, LucideHandshake],
  template: `
    <sd-page-header title="Clientes" description="Las empresas con las que trabajas, sus invitaciones y las que puedes descubrir para pedirles conexión."><sd-help topic="invitations" /></sd-page-header>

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
          @if (tab() === 'active') {
            <sd-empty-state title="Aún no trabajas con ninguna empresa" description="Acepta una invitación o pide conexión a una empresa desde la pestaña Descubrir.">
              <svg emptyIcon lucideHandshake size="22"></svg>
              <button emptyAction class="mt-4 text-sm font-medium text-primary-700 hover:underline" type="button" (click)="tab.set('discover')">Descubrir empresas</button>
            </sd-empty-state>
          } @else if (tab() === 'former') {
            <sd-empty-state title="Sin clientes anteriores" description="Aquí aparecen las empresas que rechazaste o que dejaron de tenerte en su lista. Tu historial con ellas se conserva.">
              <svg emptyIcon lucideHandshake size="22"></svg>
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
export class ClientsPage {
  /** Pestaña elegida en la URL (`?vista=`), para poder enlazar a una directamente. */
  readonly vista = input<string>();
  private readonly api = inject(PortalApi);
  protected readonly inv = rxResource({ stream: () => this.api.invitations() });
  protected readonly sent = rxResource({ stream: () => this.api.sentRequests() });
  protected readonly tab = signal<ClientTab>('active');
  private readonly _fromUrl = effect(() => { const v = this.vista(); if (isClientTab(v)) this.tab.set(v); });
  protected readonly items = computed(() => this.inv.value()?.data ?? []);
  protected readonly shown = computed(() => {
    const tab = this.tab();
    return this.items().filter((i) => clientTabOf(i.status) === tab);
  });
  protected readonly tabs = computed(() => CLIENT_TABS.map((t) => ({
    ...t,
    count: t.value === 'discover' ? undefined
      : t.value === 'sent' ? ((this.sent.value()?.data ?? []).filter((r) => r.status === 'pending').length || undefined)
      : (this.items().filter((i) => clientTabOf(i.status) === t.value).length || undefined),
  })));
  protected readonly query = signal('');
  protected readonly filtered = computed(() => filterByQuery(this.shown(), this.query(), (i) => [i.company.name]));
}
