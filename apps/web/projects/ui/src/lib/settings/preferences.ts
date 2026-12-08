import { HttpClient } from '@angular/common/http';
import { Injectable, effect, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../api/api';
import { AuthStore } from '../auth/auth.store';

/** Spec 017: preferencias por dispositivo. */
export type ThemePref = 'light' | 'dark' | 'system' | 'warm';
export type TextSize = 'normal' | 'large' | 'xlarge';
export interface Preferences { theme: ThemePref; textSize: TextSize; }

export const DEFAULT_PREFERENCES: Preferences = { theme: 'light', textSize: 'normal' };
const KEY = 'sonder.prefs';

export function readPreferences(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): Preferences {
  try {
    const raw = storage?.getItem(KEY);
    return raw ? { ...DEFAULT_PREFERENCES, ...(JSON.parse(raw) as Partial<Preferences>) } : DEFAULT_PREFERENCES;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

/** Clases que se ponen en <html>. `systemDark` = el sistema pide tema oscuro. */
export function htmlClasses(p: Preferences, systemDark: boolean): Record<string, boolean> {
  const dark = p.theme === 'dark' || (p.theme === 'system' && systemDark);
  return { dark, warm: p.theme === 'warm', 'text-large': p.textSize === 'large', 'text-xlarge': p.textSize === 'xlarge' };
}

@Injectable({ providedIn: 'root' })
export class PreferencesStore {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_URL);
  private readonly auth = inject(AuthStore);
  private appliedFor: number | null = null;
  readonly prefs = signal<Preferences>(readPreferences());
  private readonly media = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.media?.matches ?? false);

  constructor() {
    this.media?.addEventListener?.('change', (e) => this.systemDark.set(e.matches));
    // Spec 051 · CA-2, CA-3: al cargar el usuario se aplican las preferencias de su cuenta.
    effect(() => {
      const user = this.auth.user();
      if (!user || this.appliedFor === user.id) return;
      this.appliedFor = user.id;
      const saved = user.preferences;
      if (saved) this.prefs.set({ theme: saved.theme, textSize: saved.text_size });
      else void this.sync(this.prefs());
    });
    effect(() => {
      const p = this.prefs();
      globalThis.localStorage?.setItem(KEY, JSON.stringify(p));
      const root = globalThis.document?.documentElement;
      if (!root) return;
      for (const [cls, on] of Object.entries(htmlClasses(p, this.systemDark()))) root.classList.toggle(cls, on);
    });
  }

  set<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    this.prefs.update((p) => ({ ...p, [key]: value }));
    void this.sync(this.prefs());
  }

  reset() {
    this.prefs.set(DEFAULT_PREFERENCES);
    void this.sync(DEFAULT_PREFERENCES);
  }

  /** Spec 051 · CA-1, CA-4: guarda en la cuenta; si falla, el cambio sigue aplicado en el dispositivo. */
  private async sync(p: Preferences): Promise<void> {
    if (!this.auth.isAuthenticated()) return;
    try {
      await firstValueFrom(this.http.patch(`${this.base}/auth/preferences`, { theme: p.theme, text_size: p.textSize }));
    } catch {
      /* sin red: queda en el dispositivo */
    }
  }
}
