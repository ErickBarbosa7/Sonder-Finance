import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Layout de pantallas de acceso: panel de marca + formulario centrado. */
@Component({
  selector: 'sd-auth-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid min-h-dvh lg:grid-cols-2' },
  template: `
    <section class="relative hidden overflow-hidden bg-navy-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
      <div class="absolute -right-24 -top-24 size-96 rounded-full bg-primary-600/30 blur-3xl" aria-hidden="true"></div>
      <div class="absolute -bottom-32 -left-16 size-96 rounded-full bg-violet-500/20 blur-3xl" aria-hidden="true"></div>
      <p class="relative text-2xl font-bold tracking-tight">sonder<span class="text-primary-500">.</span>
        <span class="ml-2 rounded-md bg-white/10 px-2 py-0.5 align-middle text-xs font-semibold uppercase tracking-wider">{{ product() }}</span>
      </p>
      <div class="relative max-w-md">
        <h2 class="text-4xl font-semibold leading-tight tracking-tight">{{ headline() }}</h2>
        <p class="mt-4 text-lg text-slate-300">{{ tagline() }}</p>
      </div>
      <p class="relative text-sm text-slate-400">© Sonder · Compras claras. Empresas conectadas.</p>
    </section>

    <section class="flex items-center justify-center px-6 py-12">
      <div class="w-full max-w-sm">
        <p class="mb-10 text-2xl font-bold tracking-tight text-navy-900 lg:hidden">sonder<span class="text-primary-600">.</span></p>
        <ng-content />
      </div>
    </section>
  `,
})
export class SdAuthLayout {
  readonly product = input.required<string>();
  readonly headline = input('Todas tus compras, en un solo lugar.');
  readonly tagline = input('Solicitudes, cotizaciones y órdenes de compra con trazabilidad completa.');
}
