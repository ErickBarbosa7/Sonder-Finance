import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, output, signal } from '@angular/core';
import { LucideEllipsis, LucideMail, LucideMapPin, LucidePencil, LucidePhone, LucideRotateCw, LucideSend, LucideUserMinus } from '@lucide/angular';
import { SdButton, SupplierProfile } from 'ui';

const LINK: Record<string, { label: string; cls: string }> = {
  active: { label: 'Proveedor activo', cls: 'bg-success-50 text-success-800 ring-success-600/30' },
  invited: { label: 'Invitación enviada', cls: 'bg-warning-50 text-warning-800 ring-warning-500/40' },
  requested: { label: 'Te pidió conexión', cls: 'bg-primary-50 text-primary-700 ring-primary-500/30' },
  rejected: { label: 'Rechazó la invitación', cls: 'bg-slate-100 text-slate-600 ring-slate-300' },
  removed: { label: 'Quitado de tus proveedores', cls: 'bg-slate-100 text-slate-600 ring-slate-300' },
};

@Component({
  selector: 'app-supplier-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdButton, LucideMapPin, LucideMail, LucidePhone, LucideSend, LucideRotateCw, LucideEllipsis, LucidePencil, LucideUserMinus],
  host: { class: 'relative flex flex-col rounded-[var(--radius-card)] border border-slate-200 bg-white p-5', '(document:click)': 'outside($event)' },
  template: `
    @let s = supplier();
    <div class="flex items-start gap-3">
      <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-50 text-sm font-bold text-primary-700" aria-hidden="true">{{ initials() }}</span>
      <div class="min-w-0 flex-1">
        <h3 class="truncate pr-8 font-semibold text-navy-900">{{ s.name }}</h3>
        @if (s.city) { <p class="flex items-center gap-1 text-sm text-slate-500"><svg lucideMapPin size="13" aria-hidden="true"></svg>{{ s.city }}</p> }
      </div>
    </div>

    @if (canInvite() && s.link?.status === 'active' || canInvite() && s.link?.status === 'invited') {
      <div class="absolute right-3 top-3">
        <button type="button" (click)="menu.set(!menu())" [attr.aria-expanded]="menu()" aria-haspopup="menu" [attr.aria-label]="'Opciones de ' + s.name"
          class="grid size-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40">
          <svg lucideEllipsis size="18" aria-hidden="true"></svg>
        </button>
        @if (menu()) {
          <div role="menu" class="absolute right-0 z-30 mt-1 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
            @if (s.onboarded_by_us && (s.pending_activation || s.has_portal === false)) {
              <button type="button" role="menuitem" (click)="menu.set(false); edit.emit(s)" class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                <svg lucidePencil size="15" aria-hidden="true"></svg> Editar datos
              </button>
            } @else {
              <p class="px-3 py-2 text-xs text-slate-500">Sus datos los actualiza el proveedor desde su portal.</p>
            }
            <div class="my-1.5 h-px bg-slate-100" role="separator"></div>
            <button type="button" role="menuitem" (click)="menu.set(false); remove.emit(s)"
              class="group flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-danger-600 transition-colors hover:bg-danger-50 hover:text-danger-800 focus-visible:bg-danger-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger-500/40">
              <span class="grid size-7 shrink-0 place-items-center rounded-md bg-danger-50 text-danger-600 ring-1 ring-inset ring-danger-600/15 transition-colors group-hover:ring-danger-600/30">
                <svg lucideUserMinus size="15" aria-hidden="true"></svg>
              </span>
              Quitar de mis proveedores
            </button>
          </div>
        }
      </div>
    }

    <div class="mt-3 flex flex-wrap gap-1.5">
      @for (c of s.categories; track c.value) {
        <span class="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">{{ c.label }}</span>
      }
    </div>
    @if (s.description) { <p class="mt-3 line-clamp-2 text-sm text-slate-600">{{ s.description }}</p> }

    @if (s.email) {
      <dl class="mt-3 space-y-1 text-sm text-slate-600">
        <div class="flex items-center gap-2"><svg lucideMail size="14" aria-hidden="true"></svg><dt class="sr-only">Correo</dt><dd class="truncate">{{ s.email }}</dd></div>
        @if (s.phone) { <div class="flex items-center gap-2"><svg lucidePhone size="14" aria-hidden="true"></svg><dt class="sr-only">Teléfono</dt><dd>{{ s.phone }}</dd></div> }
      </dl>
    }

    <div class="mt-auto flex items-center justify-between gap-2 pt-4">
      @if (s.has_portal === false) {
        <span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-300">Sin acceso · capturas tú</span>
      } @else if (s.pending_activation) {
        <span class="rounded-full bg-warning-50 px-2.5 py-0.5 text-xs font-medium text-warning-800 ring-1 ring-inset ring-warning-500/40">Invitación pendiente</span>
      } @else if (link(); as l) {
        <span [class]="'rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ' + l.cls">{{ l.label }}</span>
      } @else { <span></span> }
      @if (canInvite() && s.pending_activation && s.onboarded_by_us) {
        <div class="flex flex-wrap justify-end gap-1.5">
          <button sdButton size="sm" variant="secondary" (click)="assignPassword.emit(s)">Asignar contraseña</button>
          <button sdButton size="sm" variant="ghost" [loading]="busy()" (click)="resend.emit(s)">
            <svg lucideRotateCw size="14" aria-hidden="true"></svg> Reenviar
          </button>
        </div>
      } @else if (canInvite() && s.link?.status === 'removed') {
        <button sdButton size="sm" variant="secondary" [loading]="busy()" (click)="invite.emit(s)">Agregar de nuevo</button>
      } @else if (canInvite() && (!s.link || s.link.status === 'rejected')) {
        <button sdButton size="sm" [loading]="busy()" (click)="invite.emit(s)">
          <svg lucideSend size="14" aria-hidden="true"></svg> {{ s.link ? 'Invitar de nuevo' : 'Invitar' }}
        </button>
      }
    </div>
  `,
})
export class SupplierCard {
  readonly supplier = input.required<SupplierProfile>();
  readonly canInvite = input(false);
  readonly busy = input(false);
  readonly invite = output<SupplierProfile>();
  readonly resend = output<SupplierProfile>();
  /** Spec 051: dar acceso al contacto pendiente sin correo. */
  readonly assignPassword = output<SupplierProfile>();
  readonly edit = output<SupplierProfile>();
  readonly remove = output<SupplierProfile>();
  protected readonly menu = signal(false);
  private readonly host = inject(ElementRef<HTMLElement>);
  protected outside(e: MouseEvent) {
    if (this.menu() && !this.host.nativeElement.contains(e.target as Node)) this.menu.set(false);
  }
  protected readonly link = computed(() => (this.supplier().link ? LINK[this.supplier().link!.status] : null));
  protected readonly initials = computed(() => this.supplier().name.split(' ').filter((w) => !['de', 'del', 'la', 'las', 'los', 'el', 'y'].includes(w.toLowerCase())).slice(0, 2).map((p) => p[0]).join('').toUpperCase());
}
