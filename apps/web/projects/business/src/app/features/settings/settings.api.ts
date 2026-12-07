import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL, CompanyRole } from 'ui';

export interface Department {
  id: number;
  name: string;
  manager: { id: number; name: string } | null;
  members_count?: number;
}

export interface CompanyUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  department: { id: number; name: string } | null;
  roles: CompanyRole[];
  is_active: boolean;
  pending: boolean;
}

export interface InviteUserPayload {
  name: string;
  email: string;
  phone?: string | null;
  department_id: number | null;
  roles: CompanyRole[];
  /** Spec 051 · CA-11: sin correo; la API devuelve una contraseña temporal. */
  deliver_password?: boolean;
}

type Data<T> = { data: T };

@Injectable({ providedIn: 'root' })
export class SettingsApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  departments() { return this.http.get<Data<Department[]>>(`${this.base}/departments`); }
  createDepartment(name: string) { return this.http.post<Data<Department>>(`${this.base}/departments`, { name }); }
  renameDepartment(id: number, name: string) { return this.http.put<Data<Department>>(`${this.base}/departments/${id}`, { name }); }
  deleteDepartment(id: number) { return this.http.delete<void>(`${this.base}/departments/${id}`); }

  users(search = '') { return this.http.get<Data<CompanyUser[]>>(`${this.base}/users`, { params: search ? { search } : {} }); }
  inviteUser(payload: InviteUserPayload) { return this.http.post<Data<CompanyUser> & { password?: string | null }>(`${this.base}/users`, payload); }
  updateUser(id: number, payload: Partial<Pick<CompanyUser, 'is_active'> & { roles: CompanyRole[]; department_id: number | null }>) {
    return this.http.patch<Data<CompanyUser>>(`${this.base}/users/${id}`, payload);
  }
  /** Spec 047: `password` vacío = la API genera una y la devuelve una sola vez. */
  assignPassword(id: number, password: string | null) { return this.http.post<Data<CompanyUser> & { password: string | null }>(`${this.base}/users/${id}/password`, password ? { password } : {}); }
  resendInvite(id: number) { return this.http.post<{ message: string }>(`${this.base}/users/${id}/resend`, {}); }
  changeEmail(id: number, email: string) { return this.http.patch<Data<CompanyUser>>(`${this.base}/users/${id}/email`, { email }); }
}
