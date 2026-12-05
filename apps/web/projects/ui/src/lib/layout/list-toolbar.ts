import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { LucideSearch } from '@lucide/angular';

/**
 * Barra de lista (026 · CA-2): búsqueda, espacio para filtros, contador y acción primaria.
 * Proyecta `[toolbarFilters]` y `[toolbarActions]`.
 */
@Component({
  selector: 'sd-list-toolbar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideSearch],
  host: { class: 'mb-5 flex flex-wrap items-center gap-3' },
  template: `
    <label class="relative w-full max-w-sm">
      <span class="sr-only">{{ searchLabel() }}</span>
      <svg lucideSearch size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true"></svg>
      <input type="search" [placeholder]="searchPlaceholder()" [value]="search()" (input)="search.set($any($event.target).value)"
        class="block h-10 w-full rounded-[var(--radius-control)] border-0 bg-white pl-9 pr-3 text-sm text-slate-900 ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-primary-600 focus:outline-none" />
    </label>

    <div class="flex flex-wrap items-center gap-3"><ng-content select="[toolbarFilters]" /></div>

    @if (count() !== undefined) {
      <p class="text-sm text-slate-500" aria-live="polite">{{ count() }} {{ count() === 1 && countLabelOne() ? countLabelOne() : countLabel() }}</p>
    }

    <div class="ml-auto flex flex-wrap items-center gap-3"><ng-content select="[toolbarActions]" /></div>
  `,
})
export class SdListToolbar {
  readonly search = model('');
  readonly searchPlaceholder = input('Buscar');
  readonly searchLabel = input('Buscar');
  readonly count = input<number>();
  readonly countLabel = input('resultados');
  /** Etiqueta en singular cuando hay un solo resultado. */
  readonly countLabelOne = input<string>();
}
