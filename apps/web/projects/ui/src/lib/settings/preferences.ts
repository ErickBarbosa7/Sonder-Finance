import { Injectable, effect, signal } from '@angular/core';

/** Spec 017: preferencias por dispositivo. */
export type ThemePref = 'light' | 'dark' | 'system';
export type TextSize = 'normal' | 'large' | 'xlarge';
export interface Preferences { theme: ThemePref; textSize: TextSize; reduceMotion: boolean; }

export const DEFAULT_PREFERENCES: Preferences = { theme: 'light', textSize: 'normal', reduceMotion: false };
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
  return { dark, 'text-large': p.textSize === 'large', 'text-xlarge': p.textSize === 'xlarge', 'reduce-motion': p.reduceMotion };
}

@Injectable({ providedIn: 'root' })
export class PreferencesStore {
  readonly prefs = signal<Preferences>(readPreferences());
  private readonly media = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
  private readonly systemDark = signal(this.media?.matches ?? false);

  constructor() {
    this.media?.addEventListener?.('change', (e) => this.systemDark.set(e.matches));
    effect(() => {
      const p = this.prefs();
      globalThis.localStorage?.setItem(KEY, JSON.stringify(p));
      const root = globalThis.document?.documentElement;
      if (!root) return;
      for (const [cls, on] of Object.entries(htmlClasses(p, this.systemDark()))) root.classList.toggle(cls, on);
    });
  }

  set<K extends keyof Preferences>(key: K, value: Preferences[K]) { this.prefs.update((p) => ({ ...p, [key]: value })); }
  reset() { this.prefs.set(DEFAULT_PREFERENCES); }
}
