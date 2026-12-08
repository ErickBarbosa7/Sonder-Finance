import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL, Priority, TimelineEntry } from 'ui';

export type RequestStatus = 'pending' | 'approved' | 'rejected' | 'cancelled' | 'in_sourcing' | 'ordered' | 'completed';

export interface PurchaseRequest {
  id: number;
  folio: string;
  title: string;
  justification: string | null;
  priority: Priority;
  status: RequestStatus;
  purchase_order_id?: number | null;
  needed_by: string;
  total_estimated: string;
  created_at: string;
  requester?: { id: number; name: string };
  created_by?: { id: number; name: string } | null;
  department?: { id: number; name: string } | null;
  items_count?: number;
  items?: { id: number; description: string; quantity: string; unit: string; estimated_unit_price: string | null }[];
  timeline?: TimelineEntry[];
  can: { decide: boolean; cancel: boolean } | null;
}

export interface Person { id: number; name: string; department: string | null; }

export interface NewRequest {
  title: string;
  justification: string | null;
  priority: Priority;
  needed_by: string;
  items: { description: string; quantity: number; unit: string; estimated_unit_price: number | null }[];
  requester_id?: number | null;
  requester_name?: string | null;
}

export interface Paginated<T> {
  data: T[];
  meta: { current_page: number; last_page: number; total: number; per_page: number };
}

export interface Dashboard {
  requests: { pending: number; approved: number; in_sourcing: number; rejected: number; pending_amount: string };
  attention: PurchaseRequest[];
  /** Spec 077 · CA-1, CA-2 (solo admin y compras). */
  sourcing: { open: number; to_compare: { id: number; folio: string; title: string; quotations: number; due_at: string | null }[] } | null;
  /** Spec 077 · CA-1, CA-4 (solo admin y compras). */
  orders: { in_progress: number; month_spend: string; to_receive: { id: number; folio: string; supplier: string; total: string }[] } | null;
  /** Spec 077 · CA-5. */
  activity: { id: string; title: string; body: string; path: string | null; at: string | null }[];
  /** Spec 019 · CA-5 (solo admin). */
  setup: { departments: boolean; team: boolean; suppliers: boolean; first_request: boolean } | null;
}

@Injectable({ providedIn: 'root' })
export class RequestsApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  list(params: { status?: string; search?: string; page?: number; per_page?: number; sort?: string; from?: string; to?: string }) {
    const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)) as Record<string, string | number>;
    return this.http.get<Paginated<PurchaseRequest>>(`${this.base}/purchase-requests`, { params: clean });
  }
  get(id: number) { return this.http.get<{ data: PurchaseRequest }>(`${this.base}/purchase-requests/${id}`); }
  approve(id: number, comment?: string) { return this.http.post<{ data: PurchaseRequest }>(`${this.base}/purchase-requests/${id}/approve`, { comment }); }
  reject(id: number, comment: string) { return this.http.post<{ data: PurchaseRequest }>(`${this.base}/purchase-requests/${id}/reject`, { comment }); }
  create(body: NewRequest) { return this.http.post<{ data: PurchaseRequest }>(`${this.base}/purchase-requests`, body); }
  people() { return this.http.get<{ data: Person[] }>(`${this.base}/users/options`); }
  dashboard() { return this.http.get<{ data: Dashboard }>(`${this.base}/dashboard`); }
}
