import { HttpClient } from '@angular/common/http';
import { Injectable, InjectionToken, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../api/api';
import { ClientApp, CompanyRole, LoginResponse, Me } from './auth.models';

/** App cliente (business | suppliers). La provee cada aplicación. */
export const CLIENT_APP = new InjectionToken<ClientApp>('CLIENT_APP');

const TOKEN_KEY = 'sonder.token';
const COMPANY_KEY = 'sonder.company';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly base = inject(API_URL);
  private readonly client = inject(CLIENT_APP);

  readonly token = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  readonly user = signal<Me | null>(null);
  private readonly selectedCompanyId = signal<number | null>(Number(localStorage.getItem(COMPANY_KEY)) || null);

  readonly isAuthenticated = computed(() => this.token() !== null);
  readonly companies = computed(() => this.user()?.companies ?? []);
  readonly company = computed(
    () => this.companies().find((c) => c.id === this.selectedCompanyId()) ?? this.companies()[0] ?? null,
  );
  readonly roles = computed(() => this.company()?.roles ?? []);
  readonly initials = computed(() =>
    (this.user()?.name ?? '').split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join(''),
  );

  hasAnyRole(...roles: CompanyRole[]): boolean {
    return this.roles().some((r) => roles.includes(r));
  }

  async login(email: string, password: string): Promise<void> {
    const res = await firstValueFrom(
      this.http.post<LoginResponse>(`${this.base}/auth/login`, { email, password, client: this.client }),
    );
    this.authenticate(res);
  }

  /** Spec 018: sesión abierta en la landing; el usuario se carga después con `restore()`. */
  adopt(token: string): void {
    this.user.set(null);
    this.setToken(token);
  }

  /** Abre sesión con una respuesta de login o registro. */
  authenticate(res: LoginResponse): void {
    this.setToken(res.token);
    this.user.set(res.user);
  }

  /** Carga el usuario si hay token. Devuelve false si la sesión ya no es válida. */
  async restore(): Promise<boolean> {
    if (!this.token()) return false;
    if (this.user()) return true;
    try {
      const res = await firstValueFrom(this.http.get<{ data: Me }>(`${this.base}/auth/me`));
      this.user.set(res.data);
      return true;
    } catch {
      this.clear();
      return false;
    }
  }

  /** Vuelve a cargar el usuario (empresa, proveedor, roles) para que la interfaz refleje cambios recientes. */
  async refresh(): Promise<void> {
    if (!this.token()) return;
    try {
      const res = await firstValueFrom(this.http.get<{ data: Me }>(`${this.base}/auth/me`));
      this.user.set(res.data);
    } catch {
      // Un 401 lo maneja el interceptor; otros errores no deben romper la pantalla.
    }
  }

  selectCompany(id: number): void {
    this.selectedCompanyId.set(id);
    localStorage.setItem(COMPANY_KEY, String(id));
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(this.http.post(`${this.base}/auth/logout`, {}));
    } finally {
      this.clear();
      await this.router.navigateByUrl('/login');
    }
  }

  /** Spec 047 · CA-3: reemplaza la contraseña temporal que dio el admin. */
  async changePassword(payload: { current_password: string; password: string; password_confirmation: string }): Promise<void> {
    const res = await firstValueFrom(this.http.post<{ user: Me }>(`${this.base}/auth/change-password`, payload));
    this.user.set(res.user);
  }

  forgotPassword(email: string) {
    return firstValueFrom(this.http.post<{ message: string }>(`${this.base}/auth/forgot-password`, { email }));
  }

  resetPassword(payload: { token: string; email: string; password: string; password_confirmation: string }) {
    return firstValueFrom(this.http.post<{ message: string }>(`${this.base}/auth/reset-password`, payload));
  }

  /** Sesión expirada o token inválido. */
  clear(): void {
    this.token.set(null);
    this.user.set(null);
    localStorage.removeItem(TOKEN_KEY);
  }

  private setToken(token: string): void {
    this.token.set(token);
    localStorage.setItem(TOKEN_KEY, token);
  }
}
