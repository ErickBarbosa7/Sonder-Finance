import { skipSessionRefresh } from '../auth/auth.interceptor';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { API_URL } from '../api/api';

export type Panel = 'business' | 'suppliers';

/**
 * Spec 042: apartados del menú que la persona ya abrió (se guardan en el servidor).
 * `ready` queda en false si la API falla: entonces no se muestran puntos ni contador (CA-13).
 */
@Injectable({ providedIn: 'root' })
export class VisitedSections {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);
  private panel: Panel | null = null;
  private key = '';

  readonly ready = signal(false);
  readonly visited = signal<ReadonlySet<string>>(new Set());

  /** `userId` evita mostrar el avance de otra persona tras cambiar de sesión. */
  load(panel: Panel, userId: number): void {
    const key = `${panel}:${userId}`;
    if (this.key === key) return;
    this.key = key;
    this.panel = panel;
    this.visited.set(new Set());
    this.ready.set(false);
    this.http.get<{ data: string[] }>(`${this.base}/me/visited-sections`, { params: { panel } }).subscribe({
      next: (res) => { this.visited.set(new Set(res.data)); this.ready.set(true); },
      error: () => this.ready.set(false),
    });
  }

  /** Marca la visita al momento (CA-10) y la guarda; un fallo al guardar no afecta la navegación. */
  visit(path: string): void {
    const panel = this.panel;
    if (!panel || !this.ready() || this.visited().has(path)) return;
    this.visited.update((s) => new Set(s).add(path));
    this.http.post(`${this.base}/me/visited-sections`, { panel, path }, { context: skipSessionRefresh() }).subscribe({ error: () => undefined });
  }
}
