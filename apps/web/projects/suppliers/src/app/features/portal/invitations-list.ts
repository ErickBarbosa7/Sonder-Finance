import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { LucideBuilding2, LucideCheck, LucideX } from '@lucide/angular';
import { RelativePipe, SdButton, SdStatusBadge, ToastService, toApiError } from 'ui';
import { Invitation, PortalApi } from './portal.api';

@Component({
  selector: 'app-invitations-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdButton, SdStatusBadge, RelativePipe, LucideBuilding2, LucideCheck, LucideX],
  template: `
    <ul class="divide-y divide-slate-100">
      @for (i of items(); track i.id) {
        <li class="flex flex-wrap items-center gap-4 px-5 py-4">
          <span class="grid size-10 place-items-center rounded-full bg-primary-50 text-primary-600" aria-hidden="true"><svg lucideBuilding2 size="18"></svg></span>
          <div class="min-w-0 flex-1">
            <p class="font-medium text-navy-900">{{ i.company.name }}</p>
            <p class="text-sm text-slate-500">
              @if (i.status === 'invited') { Te invitó {{ i.invited_at | relative }} a ser su proveedor. }
              @else if (i.status === 'active') { Cliente desde {{ i.responded_at | relative }}. }
              @else if (i.status === 'removed') { Ya no te tiene en su lista de proveedores. Tu historial se conserva. }
              @else { Rechazaste la invitación. }
            </p>
          </div>
          @if (i.status === 'invited') {
            <div class="flex gap-2">
              <button sdButton variant="secondary" size="sm" [disabled]="busy() === i.id" (click)="respond(i, 'reject')">
                <svg lucideX size="16" aria-hidden="true"></svg> Rechazar
              </button>
              <button sdButton size="sm" [loading]="busy() === i.id" (click)="respond(i, 'accept')">
                <svg lucideCheck size="16" aria-hidden="true"></svg> Aceptar
              </button>
            </div>
          } @else {
            <sd-status-badge [status]="i.status" />
          }
        </li>
      }
    </ul>
  `,
})
export class InvitationsList {
  readonly items = input.required<Invitation[]>();
  readonly changed = output<void>();
  private readonly api = inject(PortalApi);
  private readonly toast = inject(ToastService);
  protected readonly busy = signal<number | null>(null);

  protected async respond(i: Invitation, decision: 'accept' | 'reject') {
    this.busy.set(i.id);
    try {
      await firstValueFrom(this.api.respond(i.id, decision));
      this.toast.success(decision === 'accept'
        ? `¡Listo! Ahora ${i.company.name} puede enviarte solicitudes de cotización.`
        : `Rechazaste la invitación de ${i.company.name}.`);
      this.changed.emit();
    } catch (e) {
      this.toast.error(toApiError(e).message);
    } finally {
      this.busy.set(null);
    }
  }
}
