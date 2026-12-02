import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL, Category, LoginResponse, SupplierProfile } from 'ui';

export interface Invitation {
  id: number;
  status: 'invited' | 'active' | 'rejected' | 'removed';
  invited_at: string | null;
  responded_at: string | null;
  company: { id: number; name: string };
}

export interface RegisterPayload {
  user: { name: string; email: string; password: string; password_confirmation: string };
  supplier: { name: string; legal_name: string; rfc: string; email: string; phone: string; city: string; address: string; categories: string[] };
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
  invitations() { return this.http.get<{ data: Invitation[] }>(`${this.base}/supplier/invitations`); }
  respond(id: number, decision: 'accept' | 'reject') {
    return this.http.post<{ data: { id: number; status: string } }>(`${this.base}/supplier/invitations/${id}/${decision}`, {});
  }
}
