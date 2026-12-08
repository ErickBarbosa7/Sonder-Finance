import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AuthStore, ToastService, toApiError } from 'ui';
import { PurchaseRequest, RequestsApi } from './requests.api';

/** Lógica compartida de aprobar/rechazar con modal de motivo. */
@Injectable()
export class DecisionController {
  private readonly api = inject(RequestsApi);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthStore);
  /** Spec 073: quien puede pedir cotizaciones tras aprobar. */
  readonly canBuy = () => this.auth.hasAnyRole('admin', 'buyer');

  readonly rejecting = signal<PurchaseRequest | null>(null);
  readonly reason = signal('');
  readonly reasonError = signal<string | null>(null);
  readonly busyId = signal<number | null>(null);

  /** `offerNext`: el aviso trae "Pedir cotizaciones" (spec 073 · CA-1). En el detalle no hace falta (CA-2). */
  async approve(r: PurchaseRequest, offerNext = true): Promise<PurchaseRequest | null> {
    this.busyId.set(r.id);
    try {
      const res = await firstValueFrom(this.api.approve(r.id));
      const next = offerNext && this.canBuy() ? { label: 'Pedir cotizaciones', link: ['/solicitudes', r.id], queryParams: { cotizar: 1 } } : undefined;
      this.toast.success(`${r.folio} aprobada. Ya puede pasar a cotización.`, next);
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
