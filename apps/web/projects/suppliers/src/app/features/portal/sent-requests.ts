import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { LucideBuilding2, LucideSend } from '@lucide/angular';
import { SdButton, SdEmptyState, SdRecordList, SdRecordRow, SdSkeleton, ToastService, toApiError } from 'ui';
import { sentLabel } from './connection-state';
import { PortalApi, SentRequest } from './portal.api';

/** Spec 028 · CA-3, CA-6, RN-2: solicitudes que envié y su resultado. */
@Component({
  selector: 'app-sent-requests',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdButton, SdEmptyState, SdRecordList, SdRecordRow, SdSkeleton, LucideBuilding2, LucideSend],
  template: `
    @if (list.isLoading() && !list.hasValue()) {
      <div class="space-y-px overflow-hidden rounded-[var(--radius-card)] border border-slate-200">
        @for (i of [1,2]; track i) { <sd-skeleton class="h-[72px] rounded-none" /> }
      </div>
    } @else if (items().length === 0) {
      <sd-empty-state title="No has enviado solicitudes" description="En la pestaña Descubrir encuentras empresas que buscan proveedores y puedes pedirles conexión.">
        <svg emptyIcon lucideSend size="22"></svg>
        <button emptyAction class="mt-4 text-sm font-medium text-primary-700 hover:underline" type="button" (click)="discover.emit()">Descubrir empresas</button>
      </sd-empty-state>
    } @else {
      <sd-record-list>
        @for (r of items(); track r.id) {
          <sd-record-row [icon]="buildingIcon" [title]="r.company.name" [meta]="meta(r)">
            <div rowTrailing class="flex items-center gap-2">
              @if (r.status === 'pending') {
                <button sdButton variant="secondary" size="sm" type="button" [loading]="busy() === r.id" (click)="cancel(r)">Cancelar</button>
              }
              <span [class]="'rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ' + label(r).cls">{{ label(r).label }}</span>
            </div>
          </sd-record-row>
        }
      </sd-record-list>
    }
  `,
})
export class SentRequests {
  protected readonly buildingIcon = LucideBuilding2;
  private readonly api = inject(PortalApi);
  private readonly toast = inject(ToastService);
  readonly discover = output<void>();
  readonly changed = output<void>();
  protected readonly busy = signal<number | null>(null);
  readonly list = rxResource({ stream: () => this.api.sentRequests() });
  protected readonly items = computed(() => this.list.value()?.data ?? []);

  protected label(r: SentRequest) { return sentLabel(r.status); }
  protected meta(r: SentRequest): string {
    const when = r.sent_at ? new Date(r.sent_at).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) : '';
    if (r.status === 'rejected') return `Esta empresa no aceptó tu solicitud. Podrás volver a pedirlo en 30 días.`;
    if (r.status === 'accepted') return 'Ya trabajas con esta empresa.';
    return `Enviada el ${when}${r.message ? ` · “${r.message}”` : ''}`;
  }

  protected async cancel(r: SentRequest) {
    this.busy.set(r.id);
    try {
      this.toast.success((await firstValueFrom(this.api.cancelRequest(r.id))).message);
      this.list.reload();
      this.changed.emit();
    } catch (e) {
      this.toast.error(toApiError(e).message);
      this.list.reload();
    } finally {
      this.busy.set(null);
    }
  }
}
