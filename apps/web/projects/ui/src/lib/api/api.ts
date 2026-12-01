import { HttpClient } from '@angular/common/http';
import { InjectionToken, Injectable, inject } from '@angular/core';

/** URL base de la API, provista por cada app. Ej.: http://localhost:8000/api/v1 */
export const API_URL = new InjectionToken<string>('API_URL');

export interface HealthResponse { status: 'ok'; }

@Injectable({ providedIn: 'root' })
export class HealthApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);
  check() { return this.http.get<HealthResponse>(`${this.base}/health`); }
}
