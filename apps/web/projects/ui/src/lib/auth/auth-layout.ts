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
    <section class="relative hidden overflow-hidden bg-gradient-to-br from-navy-900 via-navy-900 to-primary-700 px-16 text-white lg:flex lg:flex-col lg:justify-center">
      <div class="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:48px_48px]" aria-hidden="true"></div>
      <div class="relative max-w-lg">
        <span class="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white/90">
          <span class="size-1.5 rounded-full bg-primary-300" aria-hidden="true"></span>{{ app().badge }}
        </span>
        <p class="mt-6 text-7xl font-semibold tracking-tight xl:text-8xl">Sonder</p>
        <p class="mt-5 text-lg text-white/70">{{ app().phrase }}</p>
      </div>
    </section>

    <section class="flex items-center justify-center px-6 py-12">
      <div class="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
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
