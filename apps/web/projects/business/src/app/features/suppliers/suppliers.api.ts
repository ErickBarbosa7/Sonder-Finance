import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL, Category, SupplierProfile } from 'ui';

/** Spec 028 · CA-4: solicitud de un proveedor que pide conexión. */
export interface ConnectionRequest {
  id: number;
  message: string | null;
  sent_at: string | null;
  supplier: { id: number; name: string; city: string | null; description: string | null; categories: { value: string; label: string }[] };
}

@Injectable({ providedIn: 'root' })
export class SuppliersApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  categories() { return this.http.get<{ data: Category[] }>(`${this.base}/supplier-categories`); }
  mine() { return this.http.get<{ data: SupplierProfile[] }>(`${this.base}/suppliers`); }
  directory(search: string, category: string, page = 1) {
    const params: Record<string, string | number> = { page };
    if (search) params['search'] = search;
    if (category) params['category'] = category;
    return this.http.get<{ data: SupplierProfile[]; meta: { current_page: number; last_page: number; total: number; per_page: number } }>(`${this.base}/supplier-directory`, { params });
  }
  onboard(body: { no_access?: boolean; name: string; legal_name: string; rfc: string; contact_name: string | null; email: string | null; phone: string | null; city: string | null; categories: string[]; deliver_password?: boolean }) {
    return this.http.post<{ data: SupplierProfile; message: string; password?: string | null }>(`${this.base}/suppliers`, body);
  }
  update(id: number, body: Parameters<SuppliersApi['onboard']>[0]) {
    return this.http.patch<{ data: SupplierProfile; message: string }>(`${this.base}/suppliers/${id}`, body);
  }
  remove(id: number) { return this.http.delete<{ message: string }>(`${this.base}/suppliers/${id}`); }
  /** Spec 053: contraseña temporal para el contacto pendiente; vacío = la API genera una. */
  assignPassword(id: number, password: string | null) { return this.http.post<{ password: string | null }>(`${this.base}/suppliers/${id}/password`, password ? { password } : {}); }
  resendInvite(id: number) { return this.http.post<{ message: string }>(`${this.base}/suppliers/${id}/resend-invite`, {}); }
  invite(id: number) { return this.http.post<{ message: string }>(`${this.base}/suppliers/${id}/invite`, {}); }
  requests() { return this.http.get<{ data: ConnectionRequest[] }>(`${this.base}/supplier-requests`); }
  respond(id: number, decision: 'accept' | 'reject') {
    return this.http.post<{ data: { id: number; status: string }; message: string }>(`${this.base}/supplier-requests/${id}/${decision}`, {});
  }
}
