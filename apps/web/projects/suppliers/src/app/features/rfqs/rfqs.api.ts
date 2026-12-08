import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from 'ui';

export interface SupplierRfq {
  id: number;
  folio: string;
  status: 'open' | 'awarded' | 'cancelled';
  due_at: string;
  created_at?: string;
  accepting_quotes: boolean;
  company: { id: number; name: string };
  title: string;
  items_count: number;
  invite_status: 'invited' | 'viewed' | 'quoted' | 'declined';
  quotation: { id: number; status: 'submitted' | 'selected' | 'discarded' | 'withdrawn'; total: string; captured?: boolean; revised_at?: string | null; can_revise?: boolean } | null;
}

export interface SupplierRfqDetail extends Omit<SupplierRfq, 'quotation'> {
  notes: string | null;
  request: {
    title: string;
    justification: string | null;
    needed_by: string;
    items: { id: number; description: string; quantity: string; unit: string }[];
  };
  quotation: {
    id: number; status: 'submitted' | 'selected' | 'discarded' | 'withdrawn'; captured?: boolean; revised_at?: string | null; can_revise?: boolean; subtotal: string; tax_rate: string; tax: string; total: string;
    delivery_days: number; payment_terms: string; valid_until: string; notes: string | null;
    items: { purchase_request_item_id: number; unit_price: string; notes: string | null }[];
  } | null;
}

export interface QuotationPayload {
  tax_rate: number;
  delivery_days: number;
  payment_terms: string;
  valid_until: string;
  notes?: string;
  items: { purchase_request_item_id: number; unit_price: number; notes?: string }[];
}

@Injectable({ providedIn: 'root' })
export class SupplierRfqsApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  list() { return this.http.get<{ data: SupplierRfq[] }>(`${this.base}/supplier/rfqs`); }
  get(id: number) { return this.http.get<{ data: SupplierRfqDetail }>(`${this.base}/supplier/rfqs/${id}`); }
  submit(id: number, payload: QuotationPayload) { return this.http.post<{ data: { id: number; total: string } }>(`${this.base}/supplier/rfqs/${id}/quotation`, payload); }
  decline(id: number) { return this.http.post(`${this.base}/supplier/rfqs/${id}/decline`, {}); }
}

/** Estado visible para el proveedor, combinando invitación y resultado. */
export function supplierRfqState(r: Pick<SupplierRfq, 'status' | 'accepting_quotes' | 'invite_status' | 'quotation'>):
  { label: string; tone: 'action' | 'waiting' | 'won' | 'lost' | 'closed' } {
  if (r.quotation?.status === 'selected') return { label: '¡Ganaste!', tone: 'won' };
  if (r.quotation?.status === 'discarded') return { label: 'No seleccionada', tone: 'lost' };
  if (r.quotation?.status === 'withdrawn') return { label: 'No pudiste surtir', tone: 'closed' }; // 071
  // 012 · CA-5: el cliente capturó tu cotización; puedes revisarla y corregirla mientras siga abierta.
  if (r.quotation?.captured && r.status === 'open') return { label: 'Revisa tu cotización', tone: 'action' };
  if (r.quotation?.revised_at) return { label: 'Cotización corregida', tone: 'waiting' }; // 021 · CA-5
  if (r.quotation) return { label: 'Cotización enviada', tone: 'waiting' };
  if (r.invite_status === 'declined') return { label: 'Declinaste', tone: 'closed' };
  if (r.status !== 'open' || !r.accepting_quotes) return { label: 'Cerrada', tone: 'closed' };
  return { label: 'Por cotizar', tone: 'action' };
}

/** Spec 060: qué decir cuando la solicitud se abre sin cotización tuya y ya no se puede cotizar. */
export function noQuoteMessage(r: Pick<SupplierRfq, 'invite_status' | 'status'>, company: string): string {
  if (r.invite_status === 'declined') return `Declinaste cotizar esta solicitud. ${company} ya fue avisada.`;
  if (r.status === 'cancelled') return `${company} canceló esta solicitud. Ya no necesitas cotizar.`;
  return `Esta solicitud cerró sin que enviaras una cotización.`;
}

export const STATE_CLASS: Record<string, string> = {
  action: 'bg-warning-50 text-warning-800 ring-warning-500/40',
  waiting: 'bg-primary-50 text-primary-700 ring-primary-500/30',
  won: 'bg-success-600 text-white ring-success-600',
  lost: 'bg-slate-100 text-slate-600 ring-slate-300',
  closed: 'bg-slate-100 text-slate-500 ring-slate-200',
};

/** 021 · CA-1: filtros de la lista. Cada solicitud cae en exactamente uno. */
export type RfqFilter = 'todas' | 'por_cotizar' | 'enviadas' | 'ganadas' | 'no_seleccionadas' | 'cerradas';

export const RFQ_FILTERS: { id: RfqFilter; label: string }[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'por_cotizar', label: 'Por cotizar' },
  { id: 'enviadas', label: 'Enviadas' },
  { id: 'ganadas', label: 'Ganadas' },
  { id: 'no_seleccionadas', label: 'No seleccionadas' },
  { id: 'cerradas', label: 'Cerradas' },
];

const TONE_FILTER: Record<string, RfqFilter> = { action: 'por_cotizar', waiting: 'enviadas', won: 'ganadas', lost: 'no_seleccionadas', closed: 'cerradas' };

export function rfqFilterOf(r: Parameters<typeof supplierRfqState>[0]): RfqFilter {
  return TONE_FILTER[supplierRfqState(r).tone]!;
}

export function rfqMatchesFilter(r: Parameters<typeof supplierRfqState>[0], filter: RfqFilter): boolean {
  return filter === 'todas' || rfqFilterOf(r) === filter;
}
