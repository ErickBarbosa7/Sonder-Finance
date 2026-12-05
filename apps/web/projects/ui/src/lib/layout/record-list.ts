import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideChevronRight, LucideDynamicIcon, LucideIcon } from '@lucide/angular';

/** Contenedor de lista con borde y separadores (026 · CA-4). */
@Component({
  selector: 'sd-record-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block overflow-hidden rounded-[var(--radius-card)] border border-slate-200 bg-white' },
  template: `<ul class="divide-y divide-slate-100"><ng-content /></ul>`,
})
export class SdRecordList {}

/**
 * Renglón de lista (026 · CA-4): ícono, empresa·folio, título, meta y cierre.
 * Con `link` todo el renglón navega; sin `link` se usa para filas con acciones.
 * Proyecta `[rowMeta]`, `[rowTrailing]` y `[rowActions]`.
 */
@Component({
  selector: 'sd-record-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, RouterLink, LucideDynamicIcon, LucideChevronRight],
  host: { class: 'block' },
  template: `
    <ng-template #body>
      @if (icon(); as i) {
        <span class="grid size-10 shrink-0 place-items-center rounded-full bg-primary-50 text-primary-600" aria-hidden="true">
          <svg [lucideIcon]="i" size="18"></svg>
        </span>
      }
      <div class="min-w-0 flex-1 basis-48">
        @if (eyebrow()) { <p class="text-xs font-semibold text-slate-500">{{ eyebrow() }}</p> }
        <p class="truncate text-base font-semibold text-navy-900" [class.text-slate-800]="!link()">{{ title() }}</p>
        <div class="mt-0.5 flex flex-wrap items-center gap-1 text-sm text-slate-500">
          <ng-content select="[rowMeta]" />
          @if (meta()) { <span>{{ meta() }}</span> }
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-3"><ng-content select="[rowTrailing]" /></div>
      <div class="flex items-center gap-2"><ng-content select="[rowActions]" /></div>
      @if (link()) {
        <svg lucideChevronRight size="18" class="text-slate-300 group-hover:text-slate-500" aria-hidden="true"></svg>
      }
    </ng-template>

    @if (link(); as path) {
      <a [routerLink]="path"
        class="group flex flex-wrap items-center gap-4 px-5 py-4 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-600">
        <ng-container [ngTemplateOutlet]="body" />
      </a>
    } @else {
      <div class="flex flex-wrap items-center gap-4 px-5 py-4"><ng-container [ngTemplateOutlet]="body" /></div>
    }
  `,
})
export class SdRecordRow {
  readonly link = input<string | unknown[]>();
  readonly icon = input<LucideIcon>();
  readonly eyebrow = input<string>();
  readonly title = input.required<string>();
  readonly meta = input<string>();
}
