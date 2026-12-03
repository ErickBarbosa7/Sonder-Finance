import { DestroyRef, Injectable, effect, inject, signal, untracked } from '@angular/core';

/** Lo mínimo que la campana sabe de cada aviso. */
export interface LiveItem { kind: string; at: string; }
export interface LiveChange { seq: number; kinds: ReadonlySet<string>; }

/**
 * Spec 039: avisos nuevos que trae el polling de la campana. Las pantallas se suscriben
 * por prefijo de `kind` y recargan solo lo suyo; no hay peticiones extra.
 */
@Injectable({ providedIn: 'root' })
export class LiveUpdates {
  private lastAt: string | null = null;
  readonly change = signal<LiveChange>({ seq: 0, kinds: new Set() });

  /** CA-1, CA-4, CA-8: la primera carga solo fija la marca; después publica una vez por consulta. */
  ingest(items: readonly LiveItem[]): void {
    const newest = items.reduce<string | null>((max, i) => (max === null || i.at > max ? i.at : max), null);
    if (this.lastAt === null) {
      this.lastAt = newest ?? '';
      return;
    }
    const fresh = items.filter((i) => i.at > this.lastAt!);
    if (fresh.length === 0) return;
    this.lastAt = newest;
    this.change.update((c) => ({ seq: c.seq + 1, kinds: new Set(fresh.map((i) => i.kind)) }));
  }

  /** Al cerrar sesión o cambiar de empresa. */
  reset(): void { this.lastAt = null; }
}

/** `kind` coincide con alguno de los prefijos (ej. `request_` o `order_`). */
export function matchesKinds(kinds: ReadonlySet<string>, prefixes: readonly string[]): boolean {
  return [...kinds].some((k) => prefixes.some((p) => k.startsWith(p)));
}

/** Spec 039 · CA-2, CA-3: recarga la pantalla cuando llega un aviso que le importa. Usar en un inicializador de campo. */
export function onLiveChange(prefixes: readonly string[], reload: () => void): void {
  const live = inject(LiveUpdates);
  const start = live.change().seq;
  const ref = effect(() => {
    const c = live.change();
    if (c.seq > start && matchesKinds(c.kinds, prefixes)) untracked(reload);
  });
  inject(DestroyRef).onDestroy(() => ref.destroy());
}
