import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, signal } from '@angular/core';
import { LucideChevronsUpDown, LucideLogOut, LucideCheck, LucideCircleHelp, LucideSettings } from '@lucide/angular';
import { RouterLink } from '@angular/router';
import { HelpStore } from '../help/help';
import { AuthStore } from './auth.store';
import { ROLE_LABELS } from './auth.models';

/** Tarjeta de usuario al pie del sidebar: empresa activa, rol y cerrar sesión. */
@Component({
  selector: 'sd-user-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LucideChevronsUpDown, LucideLogOut, LucideCheck, LucideCircleHelp, LucideSettings],
  host: {
    class: 'relative block',
    // Spec 061: se cierra con clic fuera o con Esc.
    '(document:click)': 'closeOutside($event)',
    '(document:keydown.escape)': 'closeWithEscape()',
  },
  template: `
    <button type="button" (click)="open.set(!open())" [attr.aria-expanded]="open()" aria-haspopup="menu"
      class="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-slate-50">
      <span class="grid size-9 shrink-0 place-items-center rounded-full bg-primary-600 text-sm font-semibold text-white" aria-hidden="true">{{ auth.initials() }}</span>
      <span class="min-w-0 flex-1">
        <span class="block truncate text-sm font-semibold text-navy-900">{{ auth.user()?.name }}</span>
        <span class="block truncate text-xs text-slate-500">{{ subtitle() }}</span>
      </span>
      <svg lucideChevronsUpDown size="16" class="text-slate-400" aria-hidden="true"></svg>
    </button>

    @if (open()) {
      <div role="menu" class="absolute bottom-full left-0 right-0 mb-2 rounded-lg border border-slate-200 bg-white p-1.5 shadow-lg">
        @if (auth.companies().length > 1) {
          <p class="px-3 pb-1 pt-2 text-xs font-medium text-slate-500">Empresa</p>
          @for (c of auth.companies(); track c.id) {
            <button type="button" role="menuitemradio" [attr.aria-checked]="c.id === auth.company()?.id" (click)="switch(c.id)"
              class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
              <span class="flex-1 truncate text-left">{{ c.name }}</span>
              @if (c.id === auth.company()?.id) { <svg lucideCheck size="16" class="text-primary-600"></svg> }
            </button>
          }
          <hr class="my-1 border-slate-100" />
        }
        <a role="menuitem" routerLink="/configuracion" (click)="open.set(false)"
          class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
          <svg lucideSettings size="16" aria-hidden="true"></svg> Configuración
        </a>
        <button type="button" role="menuitem" (click)="resetHelp()"
          class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
          <svg lucideCircleHelp size="16" aria-hidden="true"></svg> Volver a ver las ayudas
        </button>
        <button type="button" role="menuitem" (click)="auth.logout()"
          class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-danger-600 hover:bg-danger-50">
          <svg lucideLogOut size="16" aria-hidden="true"></svg> Cerrar sesión
        </button>
      </div>
    }
  `,
})
export class SdUserMenu {
  protected readonly auth = inject(AuthStore);
  protected readonly open = signal(false);
  private readonly help = inject(HelpStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected closeOutside(e: Event): void {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) this.open.set(false);
  }

  /** Devuelve el foco al botón para no perder el lugar con el teclado. */
  protected closeWithEscape(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.host.nativeElement.querySelector('button')?.focus();
  }

  protected resetHelp(): void {
    this.help.reset();
    this.open.set(false);
    location.reload();
  }
  protected readonly subtitle = computed(() => {
    const c = this.auth.company();
    const supplier = this.auth.user()?.supplier;
    if (supplier) return `Proveedor · ${supplier.name}`;
    if (!c) return this.auth.user()?.email ?? '';
    return `${ROLE_LABELS[c.roles[0]!] ?? ''} · ${c.name}`;
  });

  protected switch(id: number): void {
    this.auth.selectCompany(id);
    this.open.set(false);
    location.reload();
  }
}
