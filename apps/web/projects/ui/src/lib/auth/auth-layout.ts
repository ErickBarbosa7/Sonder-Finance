import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const APPS: Record<string, { badge: string; phrase: string }> = {
  Business: { badge: 'Empresas', phrase: 'Solicitudes, cotizaciones y órdenes de compra en un solo lugar.' },
  Suppliers: { badge: 'Proveedores', phrase: 'Cotizaciones y órdenes de compra de tus clientes en un solo lugar.' },
};

/** Layout de pantallas de acceso (spec 011): marca "Sonder" grande + una frase, formulario a la derecha. */
@Component({
  selector: 'sd-auth-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid min-h-dvh bg-slate-50 lg:grid-cols-[1.1fr_1fr]' },
  template: `
    <section class="relative hidden overflow-hidden bg-navy-900 px-16 text-white lg:flex lg:flex-col lg:justify-center">
      <div class="relative max-w-lg">
        <p class="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold uppercase tracking-wider text-white ring-1 ring-inset ring-white/25" data-testid="panel-badge">
          Panel de {{ app().badge }}
        </p>
        <p class="mt-6 text-7xl font-semibold tracking-tight xl:text-8xl">Sonder</p>
        <p class="mt-5 text-lg text-slate-300">{{ app().phrase }}</p>
      </div>
    </section>

    <section class="flex items-center justify-center px-6 py-12">
      <div class="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8">
        <div class="mb-10 lg:hidden">
          <p class="mb-3 inline-flex rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary-700 ring-1 ring-inset ring-primary-100">Panel de {{ app().badge }}</p>
          <p class="text-4xl font-semibold tracking-tight text-primary-700">Sonder</p>
          <p class="mt-2 text-sm text-slate-500">{{ app().phrase }}</p>
        </div>
        <ng-content />
      </div>
    </section>
  `,
})
export class SdAuthLayout {
  readonly product = input.required<string>();
  protected readonly app = computed(() => APPS[this.product()] ?? APPS['Business']!);
}
