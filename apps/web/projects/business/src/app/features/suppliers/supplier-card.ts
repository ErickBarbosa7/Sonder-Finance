import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { LucideMail, LucideMapPin, LucidePhone, LucideRotateCw, LucideSend } from '@lucide/angular';
import { SdButton, SupplierProfile } from 'ui';

const LINK: Record<string, { label: string; cls: string }> = {
  active: { label: 'Proveedor activo', cls: 'bg-success-50 text-success-800 ring-success-600/30' },
  invited: { label: 'Invitación enviada', cls: 'bg-warning-50 text-warning-800 ring-warning-500/40' },
  rejected: { label: 'Rechazó la invitación', cls: 'bg-slate-100 text-slate-600 ring-slate-300' },
};

@Component({
  selector: 'app-supplier-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdButton, LucideMapPin, LucideMail, LucidePhone, LucideSend, LucideRotateCw],
  host: { class: 'flex flex-col rounded-[var(--radius-card)] border border-slate-200 bg-white p-5' },
  template: `
    @let s = supplier();
    <div class="flex items-start gap-3">
      <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-50 text-sm font-bold text-primary-700" aria-hidden="true">{{ initials() }}</span>
      <div class="min-w-0 flex-1">
        <h3 class="truncate font-semibold text-navy-900">{{ s.name }}</h3>
        @if (s.city) { <p class="flex items-center gap-1 text-sm text-slate-500"><svg lucideMapPin size="13" aria-hidden="true"></svg>{{ s.city }}</p> }
      </div>
    </div>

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
      @if (s.pending_activation) {
        <span class="rounded-full bg-warning-50 px-2.5 py-0.5 text-xs font-medium text-warning-800 ring-1 ring-inset ring-warning-500/40">Invitación pendiente</span>
      } @else if (link(); as l) {
        <span [class]="'rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ' + l.cls">{{ l.label }}</span>
      } @else { <span></span> }
      @if (canInvite() && s.pending_activation && s.onboarded_by_us) {
        <button sdButton size="sm" variant="secondary" [loading]="busy()" (click)="resend.emit(s)">
          <svg lucideRotateCw size="14" aria-hidden="true"></svg> Reenviar invitación
        </button>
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
  protected readonly link = computed(() => (this.supplier().link ? LINK[this.supplier().link!.status] : null));
  protected readonly initials = computed(() => this.supplier().name.split(' ').filter((w) => !['de', 'del', 'la', 'las', 'los', 'el', 'y'].includes(w.toLowerCase())).slice(0, 2).map((p) => p[0]).join('').toUpperCase());
}
