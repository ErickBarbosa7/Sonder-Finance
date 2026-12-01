import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL, TimelineEntry } from 'ui';

export type OrderStatus = 'issued' | 'accepted' | 'in_progress' | 'delivered' | 'closed';

export interface SupplierOrder {
  id: number;
  folio: string;
  status: OrderStatus;
  next_supplier_status: OrderStatus | null;
  subtotal: string;
  tax_rate: string;
  tax: string;
  total: string;
  delivery_days: number | null;
  payment_terms: string;
  notes: string | null;
  created_at: string;
  company?: { id: number; name: string };
  purchase_request?: { id: number; folio: string; title: string; needed_by: string };
  items?: { id: number; description: string; quantity: string; unit: string; unit_price: string; amount: string; received_quantity: string }[];
  timeline?: TimelineEntry[];
}

/** Texto del botón para el siguiente paso del proveedor (RN-3). */
export const NEXT_ACTION: Record<string, { label: string; done: string }> = {
  accepted: { label: 'Aceptar orden', done: 'Orden aceptada. Avisamos al cliente.' },
  in_progress: { label: 'Marcar en proceso', done: 'Orden en proceso.' },
  delivered: { label: 'Marcar como entregada', done: 'Marcada como entregada. El cliente registrará la recepción.' },
};

@Injectable({ providedIn: 'root' })
export class SupplierOrdersApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  list() { return this.http.get<{ data: SupplierOrder[] }>(`${this.base}/supplier/purchase-orders`); }
  get(id: number) { return this.http.get<{ data: SupplierOrder }>(`${this.base}/supplier/purchase-orders/${id}`); }
  advance(id: number, status: OrderStatus) {
    return this.http.post<{ data: SupplierOrder }>(`${this.base}/supplier/purchase-orders/${id}/status`, { status });
  }

  async downloadPdf(id: number, folio: string) {
    const blob = await firstValueFrom(this.http.get(`${this.base}/supplier/purchase-orders/${id}/pdf`, { responseType: 'blob' }));
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: `${folio}.pdf` });
    a.click();
    URL.revokeObjectURL(url);
  }
}
