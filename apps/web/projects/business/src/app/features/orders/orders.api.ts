import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL, TimelineEntry } from 'ui';

export type OrderStatus = 'draft' | 'issued' | 'accepted' | 'in_progress' | 'delivered' | 'closed' | 'declined';

/** Spec 058: `adjustment` devuelve cantidades a pendiente al reabrir o corregir. */
export type ReceiptKind = 'partial' | 'complete' | 'adjustment';
export const RECEIPT_LABEL: Record<ReceiptKind, string> = {
  partial: 'Recepción parcial',
  complete: 'Recepción completa',
  adjustment: 'Corrección',
};

/** Spec 059: la recepción espera a que el proveedor marque la entrega. */
export const WAITING_FOR_DELIVERY = 'Esperando a que el proveedor marque la entrega.';

export interface OrderItem {
  id: number;
  purchase_request_item_id: number | null;
  description: string;
  quantity: string;
  unit: string;
  unit_price: string;
  amount: string;
  received_quantity: string;
  pending_quantity: string;
}

export interface PurchaseOrder {
  id: number;
  folio: string | null;
  status: OrderStatus;
  subtotal: string;
  tax_rate: string;
  tax: string;
  total: string;
  delivery_days: number | null;
  payment_terms: string;
  notes: string | null;
  quotation_id: number | null;
  /** Spec 071 */
  decline?: { reason: string; reason_label: string; note: string | null } | null;
  rfq_id?: number | null;
  replaces_order?: { id: number; folio: string | null } | null;
  created_at: string;
  supplier?: { id: number; name: string } | null;
  purchase_request?: { id: number; folio: string; title: string; needed_by: string };
  creator?: { id: number; name: string };
  items?: OrderItem[];
  receipts?: { id: number; status: ReceiptKind; notes: string | null; by: string | null; at: string; items: { purchase_order_item_id: number; quantity: string }[] }[];
  timeline?: TimelineEntry[];
}

export interface DirectOrderPayload {
  purchase_request_id: number;
  supplier_id: number | null;
  tax_rate: number;
  delivery_days?: number | null;
  payment_terms: string;
  notes?: string;
  items: { purchase_request_item_id: number; unit_price: number }[];
}

@Injectable({ providedIn: 'root' })
export class OrdersApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  list(status?: string, extra: Record<string, string> = {}, page = 1) {
    return this.http.get<{ data: PurchaseOrder[]; meta?: { current_page: number; last_page: number; total: number; per_page: number } }>(`${this.base}/purchase-orders`, { params: { ...(status ? { status } : {}), ...extra, page } });
  }
  get(id: number) { return this.http.get<{ data: PurchaseOrder }>(`${this.base}/purchase-orders/${id}`); }
  fromQuotation(quotation_id: number) { return this.http.post<{ data: PurchaseOrder }>(`${this.base}/purchase-orders`, { quotation_id }); }
  direct(payload: DirectOrderPayload) { return this.http.post<{ data: PurchaseOrder }>(`${this.base}/purchase-orders`, payload); }
  /** Spec 046: borrador sin proveedor ni folio. */
  saveDraft(payload: DirectOrderPayload) { return this.http.post<{ data: PurchaseOrder }>(`${this.base}/purchase-orders/draft`, payload); }
  updateDraft(id: number, payload: Omit<DirectOrderPayload, 'purchase_request_id'>) { return this.http.patch<{ data: PurchaseOrder }>(`${this.base}/purchase-orders/${id}`, payload); }
  issueDraft(id: number, supplier_id: number | null) { return this.http.post<{ data: PurchaseOrder }>(`${this.base}/purchase-orders/${id}/issue`, supplier_id ? { supplier_id } : {}); }
  deleteDraft(id: number) { return this.http.delete<void>(`${this.base}/purchase-orders/${id}`); }
  receive(id: number, items: { purchase_order_item_id: number; quantity: number }[], notes?: string) {
    return this.http.post<{ data: PurchaseOrder }>(`${this.base}/purchase-orders/${id}/receipts`, { items, notes });
  }

  /** Spec 058: `items` = cantidad que no llegó por artículo; sin ellos solo reabre si ya había pendientes. */
  reopen(id: number, reason: string, items: { purchase_order_item_id: number; quantity: number }[] = []) {
    return this.http.post<{ data: PurchaseOrder }>(`${this.base}/purchase-orders/${id}/reopen`, items.length ? { reason, items } : { reason });
  }

  /** Descarga el PDF con el token de sesión (no basta un enlace directo). */
  async downloadPdf(id: number, folio: string | null) {
    const blob = await firstValueFrom(this.http.get(`${this.base}/purchase-orders/${id}/pdf`, { responseType: 'blob' }));
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: `${folio ?? 'orden'}.pdf` });
    a.click();
    URL.revokeObjectURL(url);
  }
}

/** Avance de recepción en porcentaje (0-100). */
export function receivedPct(items: Pick<OrderItem, 'quantity' | 'received_quantity'>[]): number {
  const ordered = items.reduce((s, i) => s + +i.quantity, 0);
  if (!ordered) return 0;
  return Math.round((items.reduce((s, i) => s + +i.received_quantity, 0) / ordered) * 100);
}
