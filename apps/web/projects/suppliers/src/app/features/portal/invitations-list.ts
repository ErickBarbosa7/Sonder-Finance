import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { LucideBuilding2, LucideCheck, LucideX } from '@lucide/angular';
import { SdButton, SdStatusBadge, SdRecordRow, ToastService, toApiError } from 'ui';
import { clientSummary } from './clients';
import { Invitation, PortalApi } from './portal.api';

@Component({
  selector: 'app-invitations-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdButton, SdStatusBadge, SdRecordRow, LucideCheck, LucideX],
  template: `
    @for (i of items(); track i.id) {
      <sd-record-row
        [icon]="buildingIcon"
        [link]="i.status === 'invited' ? undefined : ['/clientes', i.company.id]"
        [title]="i.company.name"
        [meta]="statusMeta(i)"
      >
        <div rowTrailing class="flex items-center gap-2">
          @if (i.status === 'invited') {
            <button sdButton variant="secondary" size="sm" [disabled]="busy() === i.id" (click)="respond(i, 'reject')">
              <svg lucideX size="16" aria-hidden="true"></svg> Rechazar
            </button>
            <button sdButton size="sm" [loading]="busy() === i.id" (click)="respond(i, 'accept')">
              <svg lucideCheck size="16" aria-hidden="true"></svg> Aceptar
            </button>
          } @else {
            <sd-status-badge [status]="i.status" />
          }
        </div>
      </sd-record-row>
    }
  `,
})
export class InvitationsList {
  protected readonly buildingIcon = LucideBuilding2;
  readonly items = input.required<Invitation[]>();
  readonly changed = output<void>();
  private readonly api = inject(PortalApi);
  private readonly toast = inject(ToastService);
  protected readonly busy = signal<number | null>(null);

  protected statusMeta(i: Invitation): string {
    if (i.status === 'invited') return `Te invitó a ser su proveedor.`;
    if (i.status === 'active') return clientSummary(i.stats, i.since);
    if (i.status === 'removed') return `Ya no te tiene en su lista. Tu historial se conserva.`;
    return `Rechazaste la invitación.`;
  }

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
