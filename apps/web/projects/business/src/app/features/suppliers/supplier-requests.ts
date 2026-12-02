import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { LucideCheck, LucideInbox, LucideMapPin, LucideX } from '@lucide/angular';
import { RelativePipe, SdButton, SdCard, SdEmptyState, SdSkeleton, ToastService, toApiError } from 'ui';
import { ConnectionRequest, SuppliersApi } from './suppliers.api';

/** Spec 028 · CA-4, CA-5, CA-6: proveedores que piden ser parte de la red de la empresa. */
@Component({
  selector: 'app-supplier-requests',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdButton, SdCard, SdEmptyState, SdSkeleton, RelativePipe, LucideCheck, LucideX, LucideInbox, LucideMapPin],
  template: `
    @if (list.isLoading() && !list.hasValue()) {
      <div class="space-y-3">@for (i of [1,2]; track i) { <sd-skeleton class="h-32 rounded-xl" /> }</div>
    } @else if ((list.value()?.data ?? []).length === 0) {
      <sd-card>
        <sd-empty-state title="Sin solicitudes por ahora" description="Cuando un proveedor te pida conexión desde Sonder, lo verás aquí para aceptarlo o rechazarlo. Para recibirlas, activa «Visible para proveedores» en Mi empresa.">
          <svg emptyIcon lucideInbox size="22"></svg>
        </sd-empty-state>
      </sd-card>
    } @else {
      <ul class="space-y-3">
        @for (r of list.value()!.data; track r.id) {
          <li class="rounded-[var(--radius-card)] border border-slate-200 bg-white p-5">
            <div class="flex flex-wrap items-start justify-between gap-4">
              <div class="min-w-0">
                <h2 class="text-base font-semibold text-navy-900">{{ r.supplier.name }}</h2>
                <p class="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-slate-500">
                  @if (r.supplier.city) { <span class="inline-flex items-center gap-1"><svg lucideMapPin size="14" aria-hidden="true"></svg>{{ r.supplier.city }}</span> }
                  @if (r.sent_at) { <span>Pidió conexión {{ r.sent_at | relative }}</span> }
                </p>
                <div class="mt-2 flex flex-wrap gap-1.5">
                  @for (c of r.supplier.categories; track c.value) { <span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">{{ c.label }}</span> }
                </div>
              </div>
              @if (canRespond()) {
                <div class="flex shrink-0 gap-2">
                  <button sdButton variant="secondary" type="button" [loading]="busy() === r.id" (click)="answer(r, 'reject')"><svg lucideX size="16" aria-hidden="true"></svg> Rechazar</button>
                  <button sdButton type="button" [loading]="busy() === r.id" (click)="answer(r, 'accept')"><svg lucideCheck size="16" aria-hidden="true"></svg> Aceptar</button>
                </div>
              }
            </div>
            @if (r.supplier.description) { <p class="mt-3 text-sm text-slate-600">{{ r.supplier.description }}</p> }
            @if (r.message) { <p class="mt-3 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700">“{{ r.message }}”</p> }
          </li>
        }
      </ul>
    }
  `,
})
export class SupplierRequests {
  private readonly api = inject(SuppliersApi);
  private readonly toast = inject(ToastService);
  readonly canRespond = input(true);
  readonly answered = output<void>();
  protected readonly busy = signal<number | null>(null);
  readonly list = rxResource({ stream: () => this.api.requests() });

  protected async answer(r: ConnectionRequest, decision: 'accept' | 'reject') {
    this.busy.set(r.id);
    try {
      const res = await firstValueFrom(this.api.respond(r.id, decision));
      this.toast.success(res.message);
      this.list.reload();
      this.answered.emit();
    } catch (e) {
      this.toast.error(toApiError(e).message);
      this.list.reload();
    } finally {
      this.busy.set(null);
    }
  }
}
