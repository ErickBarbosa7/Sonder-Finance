import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL, Priority, TimelineEntry } from 'ui';

export type RfqStatus = 'open' | 'awarded' | 'cancelled';

export interface Rfq {
  id: number;
  folio: string;
  status: RfqStatus;
  due_at: string;
  accepting_quotes: boolean;
  notes: string | null;
  created_at: string;
  awarded_quotation_id: number | null;
  purchase_request?: { id: number; folio: string; status?: string; title: string; priority: Priority; needed_by: string; total_estimated: string; purchase_order_id: number | null };
  creator?: { id: number; name: string };
  suppliers?: { id: number; name: string; status: 'invited' | 'viewed' | 'quoted' | 'declined' }[];
  invited_count?: number;
  quotations_count?: number;
  timeline?: TimelineEntry[];
}

export interface QuoteCard {
  quotation_id: number;
  status: 'submitted' | 'selected' | 'discarded' | 'withdrawn';
  supplier: { id: number; name: string; city: string | null };
  subtotal: string;
  tax_rate: string;
  tax: string;
  total: string;
  delivery_days: number;
  payment_terms: string;
  valid_until: string;
  notes: string | null;
  submitted_at: string;
  badges: ('best_price' | 'fastest')[];
  diff_vs_best: string;
  diff_pct: number;
  /** 012 · CA-4 */
  revised_at?: string | null;
  captured?: { by: string | null; source: string | null; source_label: string | null; attachment: { name: string } | null } | null;
}

export interface ComparisonRow {
  item_id: number;
  description: string;
  quantity: string;
  unit: string;
  estimated_unit_price: string | null;
  prices: Record<string, { unit_price: string; amount: string; notes: string | null; is_best: boolean } | null>;
}

export interface Comparison {
  rfq: Rfq;
  quotations: QuoteCard[];
  rows: ComparisonRow[];
  pending_suppliers: { id: number; name: string; status: string; has_portal?: boolean }[];
  summary: { invited: number; received: number; best_total: string | null; estimated_total: string; spread: string | null };
}

@Injectable({ providedIn: 'root' })
export class SourcingApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  list(status?: string, extra: Record<string, string> = {}, page = 1) {
    return this.http.get<{ data: Rfq[]; meta?: { current_page: number; last_page: number; total: number; per_page: number } }>(`${this.base}/rfqs`, { params: { ...(status ? { status } : {}), ...extra, page } });
  }
  comparison(id: number) { return this.http.get<{ data: Comparison }>(`${this.base}/rfqs/${id}/comparison`); }
  create(payload: { purchase_request_id: number; due_at: string; notes?: string; supplier_ids: number[] }) {
    return this.http.post<{ data: Rfq }>(`${this.base}/rfqs`, payload);
  }
  award(id: number, quotation_id: number, reason?: string) {
    return this.http.post<{ data: Rfq }>(`${this.base}/rfqs/${id}/award`, { quotation_id, reason });
  }
  cancel(id: number, reason?: string) { return this.http.post<{ data: Rfq }>(`${this.base}/rfqs/${id}/cancel`, { reason }); }
  /** 012 · CA-2: captura con archivo opcional (multipart). */
  capture(rfqId: number, supplierId: number, body: FormData) {
    return this.http.post<{ data: { id: number; total: string }; message: string }>(`${this.base}/rfqs/${rfqId}/suppliers/${supplierId}/quotation`, body);
  }
  attachment(rfqId: number, quotationId: number) {
    return this.http.get(`${this.base}/rfqs/${rfqId}/quotations/${quotationId}/attachment`, { responseType: 'blob' });
  }
}
