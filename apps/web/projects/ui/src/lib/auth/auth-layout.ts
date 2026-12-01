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
        <p class="text-sm font-medium text-slate-400">{{ app().badge }}</p>
        <p class="mt-2 text-7xl font-semibold tracking-tight xl:text-8xl">Sonder</p>
        <p class="mt-5 text-lg text-slate-300">{{ app().phrase }}</p>
      </div>
    </section>

    <section class="flex items-center justify-center px-6 py-12">
      <div class="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8">
        <div class="mb-10 lg:hidden">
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
