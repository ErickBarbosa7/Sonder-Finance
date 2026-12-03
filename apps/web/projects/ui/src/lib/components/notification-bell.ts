import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, input, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { LucideBell, LucideCheckCheck } from '@lucide/angular';
import { API_URL } from '../api/api';
import { RelativePipe } from '../format/format';
import { LiveUpdates } from '../live/live-updates';

export interface AppNotificationItem { id: string; kind: string; title: string; body: string; path: string | null; read: boolean; at: string; }
interface ListResponse { data: AppNotificationItem[]; meta: { unread: number } }

/** Texto del contador: "9+" a partir de 10. */
export function unreadBadge(n: number): string | null {
  if (n <= 0) return null;
  return n > 9 ? '9+' : String(n);
}

const POLL_MS = 30_000; // spec 039 · CA-6 (antes 60 s, spec 007)

/** Campana con contador y panel de notificaciones (spec 007, CA-2 y CA-3). */
@Component({
  selector: 'sd-notification-bell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideBell, LucideCheckCheck, RelativePipe],
  host: { class: 'relative', '(document:click)': 'onDocClick($event)', '(document:keydown.escape)': 'open.set(false)' },
  template: `
    <button type="button" class="relative rounded-full p-2 text-slate-600 hover:bg-slate-100" (click)="toggle()"
      [attr.aria-label]="unread() ? 'Notificaciones, ' + unread() + ' sin leer' : 'Notificaciones'" [attr.aria-expanded]="open()">
      <svg lucideBell size="20" aria-hidden="true"></svg>
      @if (badge(); as b) {
        <span class="tabular absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-danger-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">{{ b }}</span>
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
        <ul class="max-h-[28rem] divide-y divide-slate-100 overflow-y-auto">
          @for (n of items(); track n.id) {
            <li>
              <button type="button" class="flex w-full gap-3 px-4 py-3 text-left hover:bg-slate-50" [class.bg-primary-50]="!n.read" (click)="go(n)">
                <span class="mt-1.5 size-2 shrink-0 rounded-full" [class]="n.read ? 'bg-transparent' : 'bg-primary-600'" aria-hidden="true"></span>
                <span class="min-w-0 flex-1">
                  <span class="block text-sm" [class]="n.read ? 'text-slate-700' : 'font-semibold text-navy-900'">{{ n.title }}</span>
                  @if (n.body) { <span class="mt-0.5 block truncate text-xs text-slate-500">{{ n.body }}</span> }
                  <span class="mt-0.5 block text-[11px] text-slate-400">{{ n.at | relative }}</span>
                </span>
                @if (!n.read) { <span class="sr-only">Sin leer</span> }
              </button>
            </li>
          } @empty {
            <li class="px-4 py-10 text-center text-sm text-slate-500">No tienes notificaciones.</li>
          }
        </ul>
      </div>
    }
  `,
})
export class SdNotificationBell implements OnInit {
  /** Ruta base en la API: '/notifications' (Business) o '/supplier/notifications'. */
  readonly endpoint = input.required<string>();

  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly live = inject(LiveUpdates);

  protected readonly open = signal(false);
  protected readonly items = signal<AppNotificationItem[]>([]);
  protected readonly unread = signal(0);
  protected badge() { return unreadBadge(this.unread()); }

  ngOnInit() {
    this.live.reset();
    void this.load();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') void this.load(); }, POLL_MS);
    // Spec 039 · CA-5: al volver a la pestaña se consulta en ese momento.
    const onVisible = () => { if (document.visibilityState === 'visible') void this.load(); };
    document.addEventListener('visibilitychange', onVisible);
    this.destroyRef.onDestroy(() => { clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); });
  }

  protected toggle() {
    this.open.update((o) => !o);
    if (this.open()) void this.load();
  }

  protected onDocClick(e: MouseEvent) {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) this.open.set(false);
  }

  protected async go(n: AppNotificationItem) {
    this.open.set(false);
    if (!n.read) {
      this.items.update((l) => l.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      this.unread.update((u) => Math.max(0, u - 1));
      try {
        const res = await firstValueFrom(this.http.post<{ meta: { unread: number } }>(`${this.url()}/${n.id}/read`, {}));
        this.unread.set(res.meta.unread);
      } catch { /* se corrige en el siguiente polling */ }
    }
    if (n.path) await this.router.navigateByUrl(n.path);
  }

  protected async readAll() {
    this.items.update((l) => l.map((x) => ({ ...x, read: true })));
    this.unread.set(0);
    try {
      await firstValueFrom(this.http.post(`${this.url()}/read-all`, {}));
    } catch {
      void this.load();
    }
  }

  private url() { return `${this.base}${this.endpoint()}`; }

  private async load() {
    try {
      const res = await firstValueFrom(this.http.get<ListResponse>(this.url()));
      this.items.set(res.data);
      this.unread.set(res.meta.unread);
      this.live.ingest(res.data);
    } catch { /* sin red: se reintenta en el siguiente ciclo */ }
  }
}
