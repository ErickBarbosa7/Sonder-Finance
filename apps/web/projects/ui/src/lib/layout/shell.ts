import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { LucideDynamicIcon, LucideIcon, LucideMenu, LucideSearch } from '@lucide/angular';
import { filter, map } from 'rxjs';
import { AuthStore } from '../auth/auth.store';
import { SdNotificationBell } from '../components/notification-bell';
import { Panel, VisitedSections } from './visited-sections';

export interface NavItem { label: string; path: string; icon: LucideIcon; badge?: number; }
export interface NavGroup { title: string; items: NavItem[]; }

/** Layout web (ver design/design.md): sidebar clara agrupada + topbar + contenido. */
@Component({
  selector: 'sd-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, LucideDynamicIcon, LucideMenu, LucideSearch, SdNotificationBell],
  template: `
    <a href="#main" class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
      Saltar al contenido
    </a>

    @if (menuOpen()) {
      <div class="fixed inset-0 z-30 bg-navy-950/40 lg:hidden" (click)="menuOpen.set(false)" aria-hidden="true"></div>
    }

    <aside [class.translate-x-0]="menuOpen()"
      class="fixed inset-y-0 left-0 z-40 flex w-64 -translate-x-full flex-col border-r border-slate-200 bg-white transition-transform lg:translate-x-0">
      <!-- Marca + nombre del panel: quien entra sabe si está en Empresas o en Proveedores (spec 042 · CA-1). -->
      <div class="flex h-16 flex-col justify-center px-6" data-testid="panel-badge">
        <span class="text-xl font-bold leading-none tracking-tight text-navy-900">sonder<span class="text-primary-600">.</span></span>
        <span class="mt-1 text-xs text-slate-500">{{ panelName() }}</span>
      </div>

      @if (pending() > 0) {
        <div class="mx-6 mb-2 mt-1" data-testid="tour-progress">
          <p class="text-xs text-slate-500">Te faltan {{ pending() }} de {{ total() }} apartados</p>
          <div class="mt-1.5 h-1 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            <div class="h-full rounded-full bg-primary-600 transition-[width]" [style.width.%]="progress()"></div>
          </div>
        </div>
      }

      <nav class="flex-1 overflow-y-auto px-3 pb-2" aria-label="Principal">
        @for (group of nav(); track group.title) {
          <p class="mb-1 mt-5 px-3 text-xs font-medium text-slate-400">{{ group.title }}</p>
          @for (item of group.items; track item.path) {
            <a [routerLink]="item.path" routerLinkActive="active" #rla="routerLinkActive" (click)="menuOpen.set(false)"
              [attr.aria-current]="rla.isActive ? 'page' : null"
              class="group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900
                     [&.active]:bg-slate-100 [&.active]:text-navy-900">
              <svg [lucideIcon]="item.icon" size="18" aria-hidden="true" class="text-slate-400 group-[.active]:text-primary-600"></svg>
              <span class="flex-1">{{ item.label }}</span>
              @if (isUnvisited(item.path)) {
                <span class="size-2 rounded-full bg-red-500" aria-hidden="true" data-testid="unvisited-dot"></span>
                <span class="sr-only">(sin revisar)</span>
              }
              @if (item.badge) {
                <span class="tabular text-xs font-semibold text-slate-500">{{ item.badge }}</span>
              }
            </a>
          }
        }
      </nav>

      <div class="border-t border-slate-200 p-4"><ng-content select="[shellUser]" /></div>
    </aside>

    <div class="lg:pl-64">
      <header class="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-slate-200 bg-white px-4 sm:px-8">
        <button type="button" class="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden" (click)="menuOpen.set(true)" aria-label="Abrir menú">
          <svg lucideMenu size="20" aria-hidden="true"></svg>
        </button>
        <span class="text-sm font-bold text-navy-900 lg:hidden">{{ panelName() }}</span>
        <label class="relative hidden w-full max-w-sm sm:block">
          <span class="sr-only">Buscar</span>
          <svg lucideSearch size="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true"></svg>
          <input type="search" placeholder="Buscar folio, proveedor…"
            class="h-9 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-600" />
        </label>
        <div class="flex flex-1 items-center justify-end gap-3"><ng-content select="[shellActions]" /></div>
        @if (notificationsEndpoint(); as ep) { <sd-notification-bell [endpoint]="ep" /> }
      </header>
      <main id="main" class="mx-auto max-w-7xl px-4 py-8 sm:px-8"><ng-content /></main>
    </div>
  `,
})
export class SdShell {
  readonly product = input.required<string>();
  readonly nav = input.required<NavGroup[]>();
  /** Endpoint de notificaciones; sin él no se muestra la campana. */
  readonly notificationsEndpoint = input<string>();
  protected readonly menuOpen = signal(false);
  protected readonly panelName = computed(() => panelName(this.product()));

  private readonly visits = inject(VisitedSections);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), map(() => this.router.url)),
    { initialValue: this.router.url },
  );
  /** Spec 042: solo cuenta lo que el rol ve en su menú (CA-12). */
  private readonly paths = computed(() => this.nav().flatMap((g) => g.items.map((i) => i.path)));
  protected readonly total = computed(() => (this.visits.ready() ? this.paths().length : 0));
  protected readonly pending = computed(() => {
    if (!this.visits.ready()) return 0;
    const seen = this.visits.visited();
    return this.paths().filter((p) => !seen.has(p)).length;
  });
  protected readonly progress = computed(() => (this.total() ? ((this.total() - this.pending()) / this.total()) * 100 : 0));

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (user) this.visits.load(panelKey(this.product()), user.id);
    });
    // Marca el apartado al llegar a él (CA-10). Va en un effect para correr después de recibir `nav`:
    // suscribirse directo a NavigationEnd disparaba NG0950 en la navegación inicial.
    effect(() => {
      const url = this.url().split(/[?#]/)[0];
      if (!this.visits.ready()) return;
      const match = this.paths().find((p) => url === p || url.startsWith(p + '/'));
      if (match) untracked(() => this.visits.visit(match));
    });
  }

  protected isUnvisited(path: string): boolean {
    return this.visits.ready() && !this.visits.visited().has(path);
  }
}

function panelKey(product: string): Panel {
  return product === 'Suppliers' ? 'suppliers' : 'business';
}

/** Nombre visible del panel, en español, a partir del producto. */
export function panelName(product: string): string {
  return product === 'Suppliers' ? 'Proveedores' : 'Empresas';
}
