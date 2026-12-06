import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { LucideChevronLeft, LucideChevronRight } from '@lucide/angular';

/** Números de página visibles: siempre primera y última, y una ventana alrededor de la actual. `null` = «…». */
export function pageWindow(current: number, last: number): (number | null)[] {
  if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1);
  const pages = new Set([1, last, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (current >= last - 2) [last - 3, last - 2, last - 1].forEach((p) => pages.add(p));
  const sorted = [...pages].filter((p) => p >= 1 && p <= last).sort((a, b) => a - b);
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? [null, p] : [p]));
}

/** Parte una lista completa en páginas (para listas que el API entrega sin paginar). */
export function pageSlice<T>(rows: T[], page: number, perPage: number): T[] {
  const start = (Math.max(page, 1) - 1) * perPage;
  return rows.slice(start, start + perPage);
}

const CONTROL = 'inline-flex size-9 items-center justify-center rounded-[var(--radius-control)] text-sm font-medium tabular ring-1 ring-inset transition-shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-600';
const IDLE = ' bg-white text-slate-700 ring-slate-300 hover:bg-slate-50 hover:ring-slate-400';

/**
 * Paginador de Sonder. Mismo lenguaje visual que `sd-select`: controles blancos con anillo,
 * página activa en tono primario. No se muestra con una sola página.
 */
@Component({
  selector: 'sd-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideChevronLeft, LucideChevronRight],
  host: { class: 'block' },
  template: `
    @if (last() > 1) {
      <nav class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3" aria-label="Paginación">
        <p class="text-sm text-slate-500 tabular" aria-live="polite">
          Mostrando <span class="font-medium text-slate-700">{{ from() }}–{{ to() }}</span> de <span class="font-medium text-slate-700">{{ total() }}</span> {{ label() }}
        </p>
        <div class="flex items-center gap-1.5">
          <button type="button" [class]="control + idle" [disabled]="page() <= 1" aria-label="Página anterior" (click)="go(page() - 1)">
            <svg lucideChevronLeft size="16" aria-hidden="true"></svg>
          </button>
          <span class="px-2 text-sm text-slate-500 tabular sm:hidden">{{ page() }} / {{ last() }}</span>
          <div class="hidden items-center gap-1.5 sm:flex">
            @for (p of pages(); track $index) {
              @if (p === null) {
                <span class="grid size-9 place-items-center text-slate-400" aria-hidden="true">…</span>
              } @else {
                <button type="button" [attr.aria-current]="p === page() ? 'page' : null" [attr.aria-label]="'Página ' + p"
                  [class]="control + (p === page() ? ' bg-primary-50 text-primary-800 ring-2 ring-primary-600' : idle)" (click)="go(p)">{{ p }}</button>
              }
            }
          </div>
          <button type="button" [class]="control + idle" [disabled]="page() >= last()" aria-label="Página siguiente" (click)="go(page() + 1)">
            <svg lucideChevronRight size="16" aria-hidden="true"></svg>
          </button>
        </div>
      </nav>
    }
  `,
  styles: `button:disabled { cursor: not-allowed; opacity: 0.45; background: var(--color-slate-100, #f1f5f9); }`,
})
export class SdPagination {
  readonly page = input.required<number>();
  readonly total = input.required<number>();
  readonly perPage = input(20);
  /** Plural de lo que se lista: «solicitudes», «órdenes»… */
  readonly label = input('registros');
  readonly pageChange = output<number>();

  protected readonly control = CONTROL;
  protected readonly idle = IDLE;
  protected readonly last = computed(() => Math.max(Math.ceil(this.total() / this.perPage()), 1));
  protected readonly pages = computed(() => pageWindow(this.page(), this.last()));
  protected readonly from = computed(() => (this.page() - 1) * this.perPage() + 1);
  protected readonly to = computed(() => Math.min(this.page() * this.perPage(), this.total()));

  protected go(p: number) {
    if (p >= 1 && p <= this.last() && p !== this.page()) this.pageChange.emit(p);
  }
}
