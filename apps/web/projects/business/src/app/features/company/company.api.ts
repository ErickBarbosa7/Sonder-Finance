import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_URL } from 'ui';

export interface CompanyData {
  id: number;
  name: string;
  legal_name: string | null;
  rfc: string | null;
  address: string | null;
  city: string | null;
  phone: string | null;
  directory_visible: boolean;
  directory_description: string | null;
  directory_categories: string[];
}

export type CompanyPayload = Omit<CompanyData, 'id'>;

@Injectable({ providedIn: 'root' })
export class CompanyApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  get() { return this.http.get<{ data: CompanyData }>(`${this.base}/company`); }
  update(payload: CompanyPayload) { return this.http.put<{ data: CompanyData }>(`${this.base}/company`, payload); }
}

/** 028 · CA-1: para aparecer ante los proveedores hay que decir qué compra la empresa. */
export function visibilityBlockers(c: Pick<CompanyPayload, 'directory_description' | 'directory_categories'>): string[] {
  const missing: string[] = [];
  if (c.directory_categories.length === 0) missing.push('Elige al menos una categoría de lo que compras.');
  if (!c.directory_description?.trim()) missing.push('Cuéntales en una frase qué compras.');
  return missing;
}
