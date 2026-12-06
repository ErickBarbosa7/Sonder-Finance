import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { LucideBell, LucideCheckCheck } from '@lucide/angular';
import { RelativePipe } from '../format/format';
import { LiveUpdates } from '../live/live-updates';
import { AppNotificationItem, NotificationsApi, UnreadMeta } from './notifications.api';

/** Texto del contador: "9+" a partir de 10. */
export function unreadBadge(n: number | null | undefined): string | null {
  if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0) return null;
  return n > 9 ? '9+' : String(n);
}

/** Página completa de notificaciones (spec 048 · CA-4). */
export const NOTIFICATIONS_PATH = '/notificaciones';

const POLL_MS = 30_000; // spec 039 · CA-6 (antes 60 s, spec 007)
const PANEL_SIZE = 8; // spec 048 · CA-3: la campana muestra las más recientes; el resto está en la página completa

type Tab = 'pending' | 'all';

/** Campana con contador de acciones pendientes y panel corto de notificaciones (specs 007 y 048). */
@Component({
  selector: 'sd-notification-bell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideBell, LucideCheckCheck, RelativePipe],
  host: { class: 'relative', '(document:click)': 'onDocClick($event)', '(document:keydown.escape)': 'open.set(false)' },
  template: `
    <button type="button" class="relative rounded-full p-2 text-slate-600 hover:bg-slate-100" (click)="toggle()"
      [attr.aria-label]="label()" [attr.aria-expanded]="open()">
      <svg lucideBell size="20" aria-hidden="true"></svg>
      @if (badge(); as b) {
        <span class="tabular absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-danger-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">{{ b }}</span>
      } @else if (unread() > 0) {
        <span class="absolute right-1.5 top-1.5 size-2 rounded-full bg-slate-400 ring-2 ring-white" aria-hidden="true"></span>
      }
    </button>

    @if (open()) {
      <div class="absolute right-0 top-12 z-40 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-[var(--radius-card)] border border-slate-200 bg-white shadow-xl" role="dialog" aria-label="Notificaciones">
        <div class="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <p class="text-sm font-semibold text-navy-900">Notificaciones</p>
          @if (unread()) {
            <button type="button" class="inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:underline" (click)="readAll()">
              <svg lucideCheckCheck size="14" aria-hidden="true"></svg> Marcar todas como leídas
            </button>
          }
        </div>
        <div class="flex gap-1 border-b border-slate-200 px-3 py-2" role="tablist" aria-label="Filtro de notificaciones">
          <button type="button" role="tab" [attr.aria-selected]="tab() === 'pending'" class="rounded-md px-2.5 py-1 text-xs font-medium" [class]="tab() === 'pending' ? 'bg-primary-50 text-primary-700' : 'text-slate-600 hover:bg-slate-100'" (click)="setTab('pending')">
            Pendientes@if (unreadAction() > 0) { <span class="tabular"> · {{ unreadAction() }}</span> }
          </button>
          <button type="button" role="tab" [attr.aria-selected]="tab() === 'all'" class="rounded-md px-2.5 py-1 text-xs font-medium" [class]="tab() === 'all' ? 'bg-primary-50 text-primary-700' : 'text-slate-600 hover:bg-slate-100'" (click)="setTab('all')">Todas</button>
        </div>
        <ul class="max-h-[24rem] divide-y divide-slate-100 overflow-y-auto">
          @for (n of shown(); track n.id) {
            <li>
              <button type="button" class="flex w-full gap-3 px-4 py-3 text-left hover:bg-slate-50" [class.bg-primary-50]="!n.read && n.group === 'action'" (click)="go(n)">
                <span class="mt-1.5 size-2 shrink-0 rounded-full" [class]="n.read ? 'bg-transparent' : n.group === 'action' ? 'bg-primary-600' : 'bg-slate-400'" aria-hidden="true"></span>
                <span class="min-w-0 flex-1">
                  <span class="block text-sm" [class]="n.read ? 'text-slate-700' : 'font-semibold text-navy-900'">{{ n.title }}</span>
                  @if (n.body) { <span class="mt-0.5 block truncate text-xs text-slate-500">{{ n.body }}</span> }
                  <span class="mt-0.5 block text-[11px] text-slate-400">{{ n.at | relative }}</span>
                </span>
                @if (!n.read) { <span class="sr-only">Sin leer</span> }
              </button>
            </li>
          } @empty {
            <li class="px-4 py-10 text-center text-sm text-slate-500">{{ tab() === 'pending' ? 'No tienes nada pendiente.' : 'No tienes notificaciones.' }}</li>
          }
        </ul>
        <div class="border-t border-slate-200 px-4 py-2.5 text-center">
          <button type="button" class="text-sm font-medium text-primary-600 hover:underline" (click)="seeAll()">Ver todas</button>
        </div>
      </div>
    }
  `,
})
export class SdNotificationBell implements OnInit {
  /** Ruta base en la API: '/notifications' (Business) o '/supplier/notifications'. */
  readonly endpoint = input.required<string>();

  private readonly api = inject(NotificationsApi);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly live = inject(LiveUpdates);

  protected readonly open = signal(false);
  protected readonly tab = signal<Tab>('pending');
  /** Las más recientes (cualquier grupo): alimenta "Todas", el contador y los avisos en vivo. */
  private readonly recent = signal<AppNotificationItem[]>([]);
  /** Pendientes de acción: solo se pide con el panel abierto. */
  private readonly pending = signal<AppNotificationItem[]>([]);
  protected readonly unread = signal(0);
  protected readonly unreadAction = signal(0);
  protected badge() { return unreadBadge(this.unreadAction()); }
  protected shown() { return this.tab() === 'pending' ? this.pending() : this.recent(); }
  protected label() {
    if (this.unreadAction() > 0) return `Notificaciones, ${this.unreadAction()} pendientes`;
    return this.unread() > 0 ? `Notificaciones, ${this.unread()} sin leer` : 'Notificaciones';
  }

  ngOnInit() {
    this.live.reset();
    void this.load();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') void this.load(); }, POLL_MS);
    // Spec 039 · CA-5: al volver a la pestaña se consulta en ese momento.
    const onVisible = () => { if (document.visibilityState === 'visible') void this.load(); };
    document.addEventListener('visibilitychange', onVisible);
    this.destroyRef.onDestroy(() => { clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); });

    // Spec 048 · CA-5: abrir un recurso marca leídas sus notificaciones.
    this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd), takeUntilDestroyed(this.destroyRef))
      .subscribe((e) => void this.markOpened(e));
  }

  protected toggle() {
    this.open.update((o) => !o);
    if (this.open()) {
      this.tab.set(this.unreadAction() > 0 ? 'pending' : 'all');
      void this.load();
    }
  }

  protected setTab(tab: Tab) {
    this.tab.set(tab);
    void this.load();
  }

  protected onDocClick(e: MouseEvent) {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) this.open.set(false);
  }

  protected seeAll() {
    this.open.set(false);
    void this.router.navigateByUrl(NOTIFICATIONS_PATH);
  }

  protected async go(n: AppNotificationItem) {
    this.open.set(false);
    if (!n.read) {
      this.markLocally(n.id);
      try { this.apply(await this.api.read(this.endpoint(), n.id)); } catch { /* se corrige en el siguiente polling */ }
    }
    if (n.path) await this.router.navigateByUrl(n.path);
  }

  protected async readAll() {
    this.recent.update((l) => l.map((x) => ({ ...x, read: true })));
    this.pending.set([]);
    this.unread.set(0);
    this.unreadAction.set(0);
    try {
      await this.api.readAll(this.endpoint());
    } catch {
      void this.load();
    }
  }

  private markLocally(id: string) {
    this.recent.update((l) => l.map((x) => (x.id === id ? { ...x, read: true } : x)));
    this.pending.update((l) => l.filter((x) => x.id !== id));
  }

  /** Una respuesta sin contadores (API anterior o incompleta) cuenta como cero, nunca como "undefined". */
  private apply(meta: Partial<UnreadMeta> | null | undefined) {
    this.unread.set(meta?.unread ?? 0);
    this.unreadAction.set(meta?.unread_action ?? 0);
  }

  /** Solo consulta si pudo haber algo que marcar; el servidor decide por la ruta. */
  private async markOpened(e: NavigationEnd) {
    if (this.unread() === 0 || e.urlAfterRedirects.startsWith(NOTIFICATIONS_PATH)) return;
    const paths = new Set([e.url, e.urlAfterRedirects].map((u) => u.split(/[?#]/)[0]));
    try {
      for (const path of paths) this.apply(await this.api.readByPath(this.endpoint(), path));
      void this.load();
    } catch { /* se corrige en el siguiente polling */ }
  }

  private async load() {
    try {
      const res = await this.api.list(this.endpoint(), { per_page: PANEL_SIZE });
      this.recent.set(res.data);
      this.apply(res.meta);
      this.live.ingest(res.data);
      if (this.open() && this.tab() === 'pending') {
        this.pending.set((await this.api.list(this.endpoint(), { group: 'action', status: 'unread', per_page: PANEL_SIZE })).data);
      }
    } catch { /* sin red: se reintenta en el siguiente ciclo */ }
  }
}
