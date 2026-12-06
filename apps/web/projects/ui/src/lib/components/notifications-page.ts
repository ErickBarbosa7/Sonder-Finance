import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LucideBell, LucideCheckCheck } from '@lucide/angular';
import { CLIENT_APP } from '../auth/auth.store';
import { RelativePipe } from '../format/format';
import { SdPageHeader } from '../layout/page-header';
import { SdEmptyState } from './feedback';
import { AppNotificationItem, NotificationGroup, NotificationsApi, NotificationsMeta, NotificationsQuery } from './notifications.api';
import { SdPagination } from './pagination';
import { SdSegmented } from './segmented';

/** Endpoint por app: Suppliers usa su prefijo. */
const BUSINESS_ENDPOINT = '/notifications';
const SUPPLIERS_ENDPOINT = '/supplier/notifications';

/** Spec 048 · CA-4: todas las notificaciones, con filtros y paginación. */
@Component({
  selector: 'sd-notifications-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdPageHeader, SdSegmented, SdPagination, SdEmptyState, RelativePipe, LucideBell, LucideCheckCheck],
  template: `
    <sd-page-header title="Notificaciones" description="Lo que requiere tu acción y lo que solo te informa.">
      @if ((meta()?.unread ?? 0) > 0) {
        <button type="button" class="inline-flex items-center gap-1.5 rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium text-primary-600 hover:bg-primary-50" (click)="readAll()">
          <svg lucideCheckCheck size="16" aria-hidden="true"></svg> Marcar todas como leídas
        </button>
      }
    </sd-page-header>

    <div class="mb-4 flex flex-wrap items-center gap-3">
      <sd-segmented [options]="groups" [value]="group()" (valueChange)="setGroup($event)" />
      <sd-segmented [options]="statuses" [value]="status()" (valueChange)="setStatus($event)" />
    </div>

    <div class="overflow-hidden rounded-[var(--radius-card)] border border-slate-200 bg-white">
      @if (items().length === 0 && !loading()) {
        <sd-empty-state title="Sin notificaciones" [description]="filtered() ? 'No hay notificaciones con estos filtros.' : 'Cuando haya novedades aparecerán aquí.'">
          <svg emptyIcon lucideBell size="22"></svg>
        </sd-empty-state>
      } @else {
        <ul class="divide-y divide-slate-100">
          @for (n of items(); track n.id) {
            <li>
              <button type="button" class="flex w-full gap-3 px-5 py-4 text-left hover:bg-slate-50" [class.bg-primary-50]="!n.read && n.group === 'action'" (click)="open(n)">
                <span class="mt-1.5 size-2 shrink-0 rounded-full" [class]="n.read ? 'bg-transparent' : n.group === 'action' ? 'bg-primary-600' : 'bg-slate-400'" aria-hidden="true"></span>
                <span class="min-w-0 flex-1">
                  <span class="flex flex-wrap items-center gap-2">
                    <span class="text-sm" [class]="n.read ? 'text-slate-700' : 'font-semibold text-navy-900'">{{ n.title }}</span>
                    @if (n.group === 'action') { <span class="rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-medium text-primary-700">Requiere acción</span> }
                  </span>
                  @if (n.body) { <span class="mt-0.5 block text-sm text-slate-500">{{ n.body }}</span> }
                  <span class="mt-1 block text-xs text-slate-400">{{ n.at | relative }}</span>
                </span>
                @if (!n.read) { <span class="sr-only">Sin leer</span> }
              </button>
            </li>
          }
        </ul>
        @if (meta(); as m) {
          <sd-pagination [page]="m.current_page" [total]="m.total" [perPage]="m.per_page" label="notificaciones" (pageChange)="go($event)" />
        }
      }
    </div>
  `,
})
export class SdNotificationsPage {
  private readonly api = inject(NotificationsApi);
  private readonly router = inject(Router);
  private readonly endpoint = inject(CLIENT_APP) === 'suppliers' ? SUPPLIERS_ENDPOINT : BUSINESS_ENDPOINT;

  protected readonly groups = [{ value: '', label: 'Todas' }, { value: 'action', label: 'Requieren acción' }, { value: 'info', label: 'Informativas' }];
  protected readonly statuses = [{ value: '', label: 'Todas' }, { value: 'unread', label: 'Sin leer' }, { value: 'read', label: 'Leídas' }];

  protected readonly group = signal<'' | NotificationGroup>('');
  protected readonly status = signal<'' | 'unread' | 'read'>('');
  protected readonly page = signal(1);
  protected readonly items = signal<AppNotificationItem[]>([]);
  protected readonly meta = signal<NotificationsMeta | null>(null);
  protected readonly loading = signal(true);
  protected readonly filtered = computed(() => this.group() !== '' || this.status() !== '');

  constructor() { void this.load(); }

  protected setGroup(v: string) { this.group.set(v as '' | NotificationGroup); this.page.set(1); void this.load(); }
  protected setStatus(v: string) { this.status.set(v as '' | 'unread' | 'read'); this.page.set(1); void this.load(); }
  protected go(page: number) { this.page.set(page); void this.load(); }

  protected async open(n: AppNotificationItem) {
    if (!n.read) {
      this.items.update((l) => l.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      try { await this.api.read(this.endpoint, n.id); } catch { /* se corrige al recargar */ }
    }
    if (n.path) await this.router.navigateByUrl(n.path);
  }

  protected async readAll() {
    try {
      await this.api.readAll(this.endpoint);
      await this.load();
    } catch { /* se puede reintentar */ }
  }

  private async load() {
    this.loading.set(true);
    const query: NotificationsQuery = { page: this.page() };
    if (this.group()) query.group = this.group() as NotificationGroup;
    if (this.status()) query.status = this.status() as 'unread' | 'read';
    try {
      const res = await this.api.list(this.endpoint, query);
      this.items.set(res.data);
      this.meta.set(res.meta);
    } finally {
      this.loading.set(false);
    }
  }
}
