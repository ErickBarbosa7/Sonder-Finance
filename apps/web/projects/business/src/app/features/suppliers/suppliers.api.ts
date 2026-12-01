import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL, Category, SupplierProfile } from 'ui';

@Injectable({ providedIn: 'root' })
export class SuppliersApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  categories() { return this.http.get<{ data: Category[] }>(`${this.base}/supplier-categories`); }
  mine() { return this.http.get<{ data: SupplierProfile[] }>(`${this.base}/suppliers`); }
  directory(search: string, category: string) {
    const params: Record<string, string> = {};
    if (search) params['search'] = search;
    if (category) params['category'] = category;
    return this.http.get<{ data: SupplierProfile[]; meta: { total: number } }>(`${this.base}/supplier-directory`, { params });
  }
  onboard(body: { no_access?: boolean; name: string; legal_name: string; rfc: string; contact_name: string | null; email: string | null; phone: string | null; city: string | null; categories: string[] }) {
    return this.http.post<{ data: SupplierProfile; message: string }>(`${this.base}/suppliers`, body);
  }
  update(id: number, body: Parameters<SuppliersApi['onboard']>[0]) {
    return this.http.patch<{ data: SupplierProfile; message: string }>(`${this.base}/suppliers/${id}`, body);
  }
  remove(id: number) { return this.http.delete<{ message: string }>(`${this.base}/suppliers/${id}`); }
  resendInvite(id: number) { return this.http.post<{ message: string }>(`${this.base}/suppliers/${id}/resend-invite`, {}); }
  invite(id: number) { return this.http.post<{ message: string }>(`${this.base}/suppliers/${id}/invite`, {}); }
}
