import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ToastService, toApiError } from 'ui';
import { PurchaseRequest, RequestsApi } from './requests.api';

/** Lógica compartida de aprobar/rechazar con modal de motivo. */
@Injectable()
export class DecisionController {
  private readonly api = inject(RequestsApi);
  private readonly toast = inject(ToastService);

  readonly rejecting = signal<PurchaseRequest | null>(null);
  readonly reason = signal('');
  readonly reasonError = signal<string | null>(null);
  readonly busyId = signal<number | null>(null);

  async approve(r: PurchaseRequest): Promise<PurchaseRequest | null> {
    this.busyId.set(r.id);
    try {
      const res = await firstValueFrom(this.api.approve(r.id));
      this.toast.success(`${r.folio} aprobada. Ya puede pasar a cotización.`);
      return res.data;
    } catch (e) {
      this.toast.error(toApiError(e).message);
      return null;
    } finally {
      this.busyId.set(null);
    }
  }

  openReject(r: PurchaseRequest) {
    this.reason.set('');
    this.reasonError.set(null);
    this.rejecting.set(r);
  }

  async confirmReject(): Promise<PurchaseRequest | null> {
    const r = this.rejecting();
    if (!r) return null;
    if (this.reason().trim().length < 3) {
      this.reasonError.set('Escribe el motivo del rechazo. El solicitante lo verá.');
      return null;
    }
    this.busyId.set(r.id);
    try {
      const res = await firstValueFrom(this.api.reject(r.id, this.reason().trim()));
      this.toast.success(`${r.folio} rechazada.`);
      this.rejecting.set(null);
      return res.data;
    } catch (e) {
      const err = toApiError(e);
      this.reasonError.set(err.fields['comment'] ?? null);
      if (!err.fields['comment']) this.toast.error(err.message);
      return null;
    } finally {
      this.busyId.set(null);
    }
  }
}
