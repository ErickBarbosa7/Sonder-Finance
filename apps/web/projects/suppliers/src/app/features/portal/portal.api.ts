import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL, Category, LoginResponse, SupplierProfile } from 'ui';

export interface Invitation {
  id: number;
  status: 'invited' | 'active' | 'rejected' | 'removed';
  invited_at: string | null;
  responded_at: string | null;
  /** Desde cuándo trabajan juntos (024). */
  since?: string | null;
  stats?: ClientStats;
  company: { id: number; name: string; city?: string | null };
}

/** Cifras de la relación con un cliente (spec 024 · CA-2). */
export interface ClientStats { rfqs_received: number; quotations_won: number; orders_open: number }

/** Detalle de un cliente (spec 024 · CA-3). */
export interface ClientDetail {
  company: { id: number; name: string; city: string | null };
  link_status: 'invited' | 'active' | 'rejected' | 'removed';
  since: string | null;
  stats: ClientStats;
  rfqs: {
    id: number; folio: string; title: string; status: 'open' | 'awarded' | 'cancelled'; due_at: string; accepting_quotes: boolean;
    invite_status: 'invited' | 'viewed' | 'quoted' | 'declined';
    quotation: { id: number; status: 'submitted' | 'selected' | 'discarded' | 'withdrawn'; total: string; revised_at?: string | null } | null;
  }[];
  orders: { id: number; folio: string; title: string; status: 'issued' | 'accepted' | 'in_progress' | 'delivered' | 'closed'; total: string; created_at: string }[];
}

export interface RegisterPayload {
  user: { name: string; email: string; password: string; password_confirmation: string };
  supplier: { name: string; legal_name: string; rfc: string; email: string; phone: string; city: string; address: string; categories: string[] };
}

/** Spec 028 · CA-2: empresa visible en el directorio. */
export interface DirectoryCompany {
  id: number;
  name: string;
  city: string | null;
  description: string | null;
  categories: { value: string; label: string }[];
  link_status: 'invited' | 'requested' | 'active' | 'rejected' | 'removed' | null;
  /** Spec 075: fecha (YYYY-MM-DD) desde la que puede volver a pedir conexión; null si ya puede. */
  retry_at?: string | null;
}

/** Spec 028 · CA-3: solicitud que envié. */
export interface SentRequest {
  id: number;
  status: 'pending' | 'accepted' | 'rejected';
  message: string | null;
  sent_at: string | null;
  responded_at: string | null;
  company: { id: number; name: string; city: string | null };
}

/** Inicio del proveedor (spec 020). */
export interface SupplierDashboard {
  invitations_pending: number;
  clients: number;
  stats: { to_quote: number; closing_48h: number; orders_to_deliver: number; won_90d: number; resolved_90d: number; win_rate: number | null };
  attention: AttentionItem[];
  setup: { profile: boolean; categories: boolean; first_invitation: boolean; first_quotation: boolean };
}

export interface AttentionItem {
  kind: 'invitation' | 'quote' | 'review' | 'order';
  id: number;
  title: string;
  company: string;
  due_at: string | null;
  link: string;
}

@Injectable({ providedIn: 'root' })
export class PortalApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  categories() { return this.http.get<{ data: Category[] }>(`${this.base}/supplier-categories`); }
  register(payload: RegisterPayload) { return this.http.post<LoginResponse>(`${this.base}/supplier/register`, payload); }
  dashboard() { return this.http.get<{ data: SupplierDashboard }>(`${this.base}/supplier/dashboard`); }
  profile() { return this.http.get<{ data: SupplierProfile }>(`${this.base}/supplier/profile`); }
  updateProfile(p: Record<string, unknown>) { return this.http.put<{ data: SupplierProfile }>(`${this.base}/supplier/profile`, p); }
  companyDirectory(search: string, category: string) {
    const params: Record<string, string> = {};
    if (search) params['search'] = search;
    if (category) params['category'] = category;
    return this.http.get<{ data: DirectoryCompany[] }>(`${this.base}/supplier/company-directory`, { params });
  }
  requestConnection(companyId: number, message: string) {
    return this.http.post<{ data: { id: number; status: string }; message: string }>(`${this.base}/supplier/companies/${companyId}/request`, { message: message.trim() || null });
  }
  client(companyId: number) { return this.http.get<{ data: ClientDetail }>(`${this.base}/supplier/clients/${companyId}`); }
  sentRequests() { return this.http.get<{ data: SentRequest[] }>(`${this.base}/supplier/requests`); }
  cancelRequest(id: number) { return this.http.delete<{ message: string }>(`${this.base}/supplier/requests/${id}`); }
  invitations() { return this.http.get<{ data: Invitation[] }>(`${this.base}/supplier/invitations`); }
  respond(id: number, decision: 'accept' | 'reject') {
    return this.http.post<{ data: { id: number; status: string } }>(`${this.base}/supplier/invitations/${id}/${decision}`, {});
  }
}
