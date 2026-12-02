import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LucideBuilding2, LucideDynamicIcon, LucideIcon, LucideMenu, LucideSearch, LucideTruck } from '@lucide/angular';
import { SdNotificationBell } from '../components/notification-bell';

export interface NavItem { label: string; path: string; icon: LucideIcon; badge?: number; }
export interface NavGroup { title: string; items: NavItem[]; }

/** Layout web (ver design/design.md): sidebar clara agrupada + topbar + contenido. */
@Component({
  selector: 'sd-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive, LucideBuilding2, LucideDynamicIcon, LucideMenu, LucideSearch, LucideTruck, SdNotificationBell],
  template: `
    <a href="#main" class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
      Saltar al contenido
    </a>

    @if (menuOpen()) {
      <div class="fixed inset-0 z-30 bg-navy-950/40 lg:hidden" (click)="menuOpen.set(false)" aria-hidden="true"></div>
    }

    <aside [class.translate-x-0]="menuOpen()"
      class="fixed inset-y-0 left-0 z-40 flex w-64 -translate-x-full flex-col border-r border-slate-200 bg-white transition-transform lg:translate-x-0">
      <div class="flex h-16 items-center gap-2 px-6">
        <span class="text-xl font-bold tracking-tight text-navy-900">sonder<span class="text-primary-600">.</span></span>
      </div>

      <!-- Identifica el panel: quien entra siempre sabe si está en Empresa o en Proveedores. -->
      <div class="mx-3 mb-1 flex items-center gap-3 rounded-xl bg-primary-50 px-3 py-3 ring-1 ring-inset ring-primary-100" data-testid="panel-badge">
        <span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-600 text-white" aria-hidden="true">
          @if (isSupplier()) { <svg lucideTruck size="18"></svg> } @else { <svg lucideBuilding2 size="18"></svg> }
        </span>
        <span class="min-w-0">
          <span class="block text-[11px] font-semibold uppercase tracking-wider text-primary-700">Panel de</span>
          <span class="block truncate text-lg font-bold leading-tight text-navy-900">{{ panelName() }}</span>
        </span>
      </div>

      <nav class="flex-1 overflow-y-auto px-3 py-2" aria-label="Principal">
        @for (group of nav(); track group.title) {
          <p class="mb-1 mt-5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{{ group.title }}</p>
          @for (item of group.items; track item.path) {
            <a [routerLink]="item.path" routerLinkActive="active" #rla="routerLinkActive" (click)="menuOpen.set(false)"
              [attr.aria-current]="rla.isActive ? 'page' : null"
              class="group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900
                     [&.active]:bg-primary-50 [&.active]:text-primary-700">
              <span class="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-primary-600 opacity-0 group-[.active]:opacity-100" aria-hidden="true"></span>
              <svg [lucideIcon]="item.icon" size="18" aria-hidden="true"></svg>
              <span class="flex-1">{{ item.label }}</span>
              @if (item.badge) {
                <span class="tabular rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 group-[.active]:bg-primary-100 group-[.active]:text-primary-700">{{ item.badge }}</span>
              }
            </a>
          }
        }
      </nav>

      <div class="border-t border-slate-200 p-4"><ng-content select="[shellUser]" /></div>
    </aside>

    <div class="lg:pl-64">
      <header class="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-slate-200 bg-white/85 px-4 backdrop-blur sm:px-8">
        <button type="button" class="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden" (click)="menuOpen.set(true)" aria-label="Abrir menú">
          <svg lucideMenu size="20" aria-hidden="true"></svg>
        </button>
        <span class="text-sm font-bold text-navy-900 lg:hidden">{{ panelName() }}</span>
        <label class="relative hidden w-full max-w-sm sm:block">
          <span class="sr-only">Buscar</span>
          <svg lucideSearch size="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true"></svg>
          <input type="search" placeholder="Buscar folio, proveedor…"
            class="h-9 w-full rounded-lg bg-slate-100 pl-9 pr-12 text-sm placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-600" />
          <kbd class="absolute right-2 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 text-[11px] text-slate-500">⌘K</kbd>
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
  protected readonly isSupplier = computed(() => this.product() === 'Suppliers');
  protected readonly panelName = computed(() => panelName(this.product()));
}

/** Nombre visible del panel, en español, a partir del producto. */
export function panelName(product: string): string {
  return product === 'Suppliers' ? 'Proveedores' : 'Empresas';
}
