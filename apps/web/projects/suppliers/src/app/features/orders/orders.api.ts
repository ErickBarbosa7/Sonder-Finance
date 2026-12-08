import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL, TimelineEntry } from 'ui';

export type OrderStatus = 'issued' | 'accepted' | 'in_progress' | 'delivered' | 'closed' | 'declined';

/** Spec 071 · RN-2: motivos para no surtir una orden (mismos valores que el API). */
export type DeclineReason = 'out_of_stock' | 'price_changed' | 'cannot_meet_date' | 'other';
export const DECLINE_REASONS: { value: DeclineReason; label: string }[] = [
  { value: 'out_of_stock', label: 'Sin existencia' },
  { value: 'price_changed', label: 'Cambió el precio' },
  { value: 'cannot_meet_date', label: 'No llego a la fecha de entrega' },
  { value: 'other', label: 'Otro' },
];

export interface SupplierOrder {
  id: number;
  folio: string;
  status: OrderStatus;
  next_supplier_status: OrderStatus | null;
  decline?: { reason: DeclineReason; reason_label: string; note: string | null } | null;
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
  items?: { id: number; description: string; quantity: string; unit: string; unit_price: string; amount: string; received_quantity: string; pending_quantity?: string }[];
  receipts?: OrderReceipt[];
  timeline?: TimelineEntry[];
}

/** Spec 058: `adjustment` devuelve cantidades a pendiente al reabrir o corregir una orden. */
export type ReceiptKind = 'partial' | 'complete' | 'adjustment';
export const RECEIPT_LABEL: Record<ReceiptKind, string> = {
  partial: 'Recepción parcial',
  complete: 'Recepción completa',
  adjustment: 'Corrección',
};

/** Lo que la empresa registró como recibido (022 · CA-4). */
export interface OrderReceipt {
  id: number;
  status: ReceiptKind;
  notes: string | null;
  by: string | null;
  at: string;
  items: { purchase_order_item_id: number; quantity: string }[];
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
  decline(id: number, reason: DeclineReason, note?: string) {
    return this.http.post<{ data: SupplierOrder }>(`${this.base}/supplier/purchase-orders/${id}/decline`, { reason, note: note?.trim() || undefined });
  }
  advance(id: number, status: OrderStatus, note?: string) {
    return this.http.post<{ data: SupplierOrder }>(`${this.base}/supplier/purchase-orders/${id}/status`, { status, note: note?.trim() || undefined });
  }

  async downloadPdf(id: number, folio: string) {
    const blob = await firstValueFrom(this.http.get(`${this.base}/supplier/purchase-orders/${id}/pdf`, { responseType: 'blob' }));
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: `${folio}.pdf` });
    a.click();
    URL.revokeObjectURL(url);
  }
}

/** 022 · CA-1: filtros de la lista. Cada orden cae en exactamente uno. */
export type OrderFilter = 'todas' | 'nuevas' | 'en_proceso' | 'entregadas' | 'cerradas';

export const ORDER_FILTERS: { id: OrderFilter; label: string }[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'nuevas', label: 'Nuevas' },
  { id: 'en_proceso', label: 'En proceso' },
  { id: 'entregadas', label: 'Entregadas' },
  { id: 'cerradas', label: 'Cerradas' },
];

const STATUS_FILTER: Record<OrderStatus, OrderFilter> = {
  issued: 'nuevas', accepted: 'en_proceso', in_progress: 'en_proceso', delivered: 'entregadas', closed: 'cerradas', declined: 'cerradas',
};

export function orderFilterOf(o: Pick<SupplierOrder, 'status'>): OrderFilter { return STATUS_FILTER[o.status]; }
export function orderMatchesFilter(o: Pick<SupplierOrder, 'status'>, f: OrderFilter): boolean { return f === 'todas' || orderFilterOf(o) === f; }

/** Fecha comprometida de entrega: emisión + días de entrega (022 · CA-1). Sin días, no hay compromiso. */
export function promisedAt(o: Pick<SupplierOrder, 'created_at' | 'delivery_days'>): Date | null {
  if (o.delivery_days === null || o.delivery_days === undefined) return null;
  const d = new Date(o.created_at);
  d.setDate(d.getDate() + o.delivery_days);
  return d;
}

/** Atrasada: ya pasó la fecha comprometida y todavía no se entrega. */
export function isLate(o: Pick<SupplierOrder, 'status' | 'created_at' | 'delivery_days'>, now: Date = new Date()): boolean {
  const due = promisedAt(o);
  return !!due && due.getTime() < now.getTime() && ['issued', 'accepted', 'in_progress'].includes(o.status);
}

/** Cantidad que falta por recibir de un artículo (022 · CA-4). */
export function missingQuantity(i: { quantity: string; received_quantity: string }): number {
  return Math.max(0, +i.quantity - +i.received_quantity);
}

export const NOTE_LIMIT = 300;
