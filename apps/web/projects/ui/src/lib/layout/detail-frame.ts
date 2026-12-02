import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideArrowLeft } from '@lucide/angular';

/**
 * Marco de detalle (026 · CA-5): regreso, encabezado proyectado y cuerpo en una o dos columnas.
 * Proyecta `[detailHeading]`, `[detailActions]` y `[detailAside]`; el resto va a la columna principal.
 */
@Component({
  selector: 'sd-detail-frame',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LucideArrowLeft],
  template: `
    <a [routerLink]="backPath()" class="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-800">
      <svg lucideArrowLeft size="16" aria-hidden="true"></svg> {{ backLabel() }}
    </a>

    <header class="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div class="min-w-0"><ng-content select="[detailHeading]" /></div>
      <div class="flex flex-wrap items-center gap-2"><ng-content select="[detailActions]" /></div>
    </header>

    <div [class]="aside() ? 'grid gap-6 lg:grid-cols-3' : 'grid gap-6'">
      <!-- El slot del panel va primero para que el contenido marcado con [detailAside] no caiga en el slot por defecto. -->
      @if (aside()) {
        <div class="order-2 min-w-0 space-y-6"><ng-content select="[detailAside]" /></div>
      }
      <div [class]="aside() ? 'order-1 min-w-0 lg:col-span-2' : 'min-w-0'"><ng-content /></div>
    </div>
  `,
})
export class SdDetailFrame {
  readonly backLabel = input.required<string>();
  readonly backPath = input.required<string>();
  readonly aside = input(false);
}
