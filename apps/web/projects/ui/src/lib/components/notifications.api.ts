import { skipSessionRefresh } from '../auth/auth.interceptor';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../api/api';

/** Spec 048 · RN-1: `action` pide una acción de la persona; `info` solo informa. */
export type NotificationGroup = 'action' | 'info';

export interface AppNotificationItem {
  id: string;
  kind: string;
  group: NotificationGroup;
  title: string;
  body: string;
  path: string | null;
  read: boolean;
  at: string;
}

export interface NotificationsMeta {
  unread: number;
  unread_action: number;
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface NotificationsPage { data: AppNotificationItem[]; meta: NotificationsMeta }
export interface UnreadMeta { unread: number; unread_action: number }
export interface NotificationsQuery { group?: NotificationGroup; status?: 'unread' | 'read'; page?: number; per_page?: number }

/** Endpoint de notificaciones por app: '/notifications' (Business) o '/supplier/notifications' (Suppliers). */
@Injectable({ providedIn: 'root' })
export class NotificationsApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);

  list(endpoint: string, query: NotificationsQuery = {}): Promise<NotificationsPage> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) if (value !== undefined) params = params.set(key, String(value));
    return firstValueFrom(this.http.get<NotificationsPage>(this.url(endpoint), { params }));
  }

  async read(endpoint: string, id: string): Promise<UnreadMeta> {
    return (await firstValueFrom(this.http.post<{ meta: UnreadMeta }>(`${this.url(endpoint)}/${id}/read`, {}, { context: skipSessionRefresh() }))).meta;
  }

  async readAll(endpoint: string): Promise<UnreadMeta> {
    return (await firstValueFrom(this.http.post<{ meta: UnreadMeta }>(`${this.url(endpoint)}/read-all`, {}, { context: skipSessionRefresh() }))).meta;
  }

  /** Spec 048 · CA-5: marca leídas las que apuntan a la pantalla que se abrió. */
  async readByPath(endpoint: string, path: string): Promise<UnreadMeta> {
    return (await firstValueFrom(this.http.post<{ meta: UnreadMeta }>(`${this.url(endpoint)}/read-by-path`, { path }, { context: skipSessionRefresh() }))).meta;
  }

  private url(endpoint: string) { return `${this.base}${endpoint}`; }
}
