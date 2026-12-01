import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  LucideArrowRight, LucideBadgeCheck, LucideBuilding2, LucideChartBar, LucideChevronDown, LucideHandshake, LucideStore,
} from '@lucide/angular';
import { RouterLink } from '@angular/router';
import { environment } from '../environments/environment';

interface Step { who: string; title: string; text: string; }
interface Faq { q: string; a: string; }

/** Spec 018 · Landing pública de Sonder (inicio). */
@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink, LucideArrowRight, LucideBadgeCheck, LucideBuilding2, LucideChartBar, LucideChevronDown, LucideHandshake, LucideStore,
  ],
  template: `
    <a href="#contenido" class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">Saltar al contenido</a>

    <!-- Barra superior (CA-1) -->
    <header class="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur">
      <nav aria-label="Principal" class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <a href="#" class="text-xl font-semibold tracking-tight text-navy-900">Sonder</a>
        <div class="hidden items-center gap-7 text-sm text-slate-600 md:flex">
          <a href="#como-funciona" class="hover:text-slate-900">Cómo funciona</a>
          <a href="#comparador" class="hover:text-slate-900">Comparador</a>
          <a href="#proveedores" class="hover:text-slate-900">Proveedores</a>
          <a href="#preguntas" class="hover:text-slate-900">Preguntas</a>
        </div>
        <a routerLink="/iniciar-sesion" class="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-800 hover:bg-slate-50">Iniciar sesión</a>
      </nav>
    </header>

    <main id="contenido">
      <!-- Hero (CA-1) -->
      <section class="relative overflow-hidden bg-navy-900 text-white">
        <div class="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:py-28 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <h1 class="text-6xl font-semibold tracking-tight sm:text-7xl">Sonder</h1>
            <p class="mt-5 max-w-xl text-xl leading-relaxed text-slate-300">
              Las compras de tu empresa en un solo lugar: alguien pide, se autoriza, se comparan cotizaciones y se hace el pedido.
            </p>
            <div class="mt-9 flex flex-wrap gap-3">
              <a routerLink="/crear-cuenta" class="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-base font-semibold text-[#0b1b3a] hover:bg-slate-100">
                Soy empresa <svg lucideArrowRight size="18" aria-hidden="true"></svg>
              </a>
              <a [href]="suppliersUrl + '/registro'" class="inline-flex h-12 items-center gap-2 rounded-xl border border-white/30 px-6 text-base font-semibold text-white hover:bg-white/10">
                Soy proveedor
              </a>
            </div>
            <p class="mt-4 text-sm text-slate-400">¿Ya tienes cuenta? <a routerLink="/iniciar-sesion" class="font-medium text-white underline-offset-4 hover:underline">Inicia sesión</a> · Para proveedores es gratis.</p>
          </div>

          <!-- Maqueta del comparador (CA-3) -->
          <div aria-hidden="true" class="rounded-2xl bg-white p-5 text-slate-900 shadow-2xl ring-1 ring-black/5 [color-scheme:light]" style="--surface:#fff">
            <p class="text-xs text-[#64748b]">Toallas y sábanas · 3 cotizaciones</p>
            <p class="mt-1 text-base font-semibold text-[#0b1b3a]">Blancos del Centro es la más barata: $51,643.20</p>
            <p class="mt-0.5 text-xs text-[#475569]">$2,853.60 menos (5.2%) que la siguiente · Textiles Bajío entrega en 3 días</p>
            <ul class="mt-4 space-y-3">
              @for (b of mockBars; track b.name) {
                <li>
                  <div class="flex justify-between text-xs"><span class="text-[#334155]">{{ b.name }}</span><span class="font-semibold tabular" [style.color]="b.best ? '#15803d' : '#0f172a'">{{ b.total }}</span></div>
                  <div class="mt-1 h-2.5 rounded-sm bg-[#f1f5f9]"><div class="h-full rounded-sm" [style.width.%]="b.pct" [style.background]="b.best ? '#16a34a' : '#94a3b8'"></div></div>
                  <p class="mt-0.5 text-[11px] text-[#64748b]">{{ b.days }}</p>
                </li>
              }
            </ul>
            <div class="mt-4 flex justify-end"><span class="rounded-lg bg-[#eff6ff] px-3 py-1.5 text-xs font-semibold text-[#1d4ed8]">Elegir ›</span></div>
          </div>
        </div>
      </section>

      <!-- Cómo funciona (CA-2) -->
      <section id="como-funciona" aria-labelledby="como-title" class="mx-auto max-w-6xl px-5 py-20 md:py-24">
        <h2 id="como-title" class="text-3xl font-semibold tracking-tight text-navy-900 sm:text-4xl">Cómo funciona</h2>
        <p class="mt-3 max-w-2xl text-lg text-slate-600">Cada compra sigue el mismo camino. Todos saben en qué va y quién sigue.</p>
        <ol class="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          @for (s of steps; track s.title; let i = $index) {
            <li class="relative rounded-2xl border border-slate-200 bg-white p-5">
              <span class="grid size-9 place-items-center rounded-full bg-primary-600 text-sm font-semibold text-white" aria-hidden="true">{{ i + 1 }}</span>
              <h3 class="mt-4 text-base font-semibold text-navy-900">{{ s.title }}</h3>
              <p class="mt-1.5 text-sm leading-6 text-slate-600">{{ s.text }}</p>
              <p class="mt-3 text-xs font-medium text-primary-700">{{ s.who }}</p>
            </li>
          }
        </ol>
      </section>

      <!-- Comparador (CA-3) -->
      <section id="comparador" aria-labelledby="cmp-title" class="border-y border-slate-200 bg-white">
        <div class="mx-auto grid max-w-6xl gap-12 px-5 py-20 md:py-24 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 id="cmp-title" class="text-3xl font-semibold tracking-tight text-navy-900 sm:text-4xl">Compara cotizaciones sin hacer cuentas</h2>
            <p class="mt-3 text-lg text-slate-600">Olvídate de pasar precios a una hoja de cálculo. Sonder las pone lado a lado.</p>
            <ul class="mt-8 space-y-6">
              @for (p of comparePoints; track p.title) {
                <li class="flex gap-4">
                  <span class="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-700" aria-hidden="true">
                    @switch (p.icon) {
                      @case ('verdict') { <svg lucideBadgeCheck size="20"></svg> }
                      @case ('bars') { <svg lucideChartBar size="20"></svg> }
                      @default { <svg lucideHandshake size="20"></svg> }
                    }
                  </span>
                  <div>
                    <h3 class="font-semibold text-navy-900">{{ p.title }}</h3>
                    <p class="mt-1 text-slate-600">{{ p.text }}</p>
                  </div>
                </li>
              }
            </ul>
          </div>
          <div aria-hidden="true" class="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <div class="grid grid-cols-[1fr_auto_auto] gap-x-4 gap-y-3 text-sm">
              <span class="text-xs text-slate-500">Artículo</span><span class="text-right text-xs text-slate-500">Blancos</span><span class="text-right text-xs text-slate-500">Textiles</span>
              <span class="text-slate-800">Toalla 70×140</span><span class="text-right font-semibold tabular text-success-700">$172.00</span><span class="text-right tabular text-slate-800">$189.00<span class="block text-xs text-danger-600">+$17.00</span></span>
              <span class="text-slate-800">Juego de sábanas</span><span class="text-right font-semibold tabular text-success-700">$398.00</span><span class="text-right tabular text-slate-800">$405.00<span class="block text-xs text-danger-600">+$7.00</span></span>
              <span class="border-t border-slate-200 pt-3 font-semibold text-navy-900">Entrega</span><span class="border-t border-slate-200 pt-3 text-right text-slate-700">8 días</span><span class="border-t border-slate-200 pt-3 text-right font-semibold text-slate-900">3 días</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Para empresas / para proveedores (CA-4) -->
      <section aria-label="Para quién es Sonder" class="mx-auto grid max-w-6xl gap-6 px-5 py-20 md:py-24 lg:grid-cols-2">
        <article class="flex flex-col rounded-2xl border border-slate-200 bg-white p-8">
          <span class="grid size-11 place-items-center rounded-xl bg-primary-50 text-primary-700" aria-hidden="true"><svg lucideBuilding2 size="22"></svg></span>
          <h2 class="mt-5 text-2xl font-semibold text-navy-900">Para empresas</h2>
          <ul class="mt-5 flex-1 space-y-3 text-slate-700">
            @for (b of forCompanies; track b) { <li class="flex gap-2.5"><svg lucideBadgeCheck size="18" class="mt-0.5 shrink-0 text-success-600" aria-hidden="true"></svg>{{ b }}</li> }
          </ul>
          <a routerLink="/crear-cuenta" class="mt-8 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 font-semibold text-white hover:bg-primary-700">
            Crear cuenta de empresa <svg lucideArrowRight size="17" aria-hidden="true"></svg>
          </a>
        </article>
        <article id="proveedores" class="flex flex-col rounded-2xl border border-slate-200 bg-white p-8">
          <span class="grid size-11 place-items-center rounded-xl bg-success-50 text-success-700" aria-hidden="true"><svg lucideStore size="22"></svg></span>
          <h2 class="mt-5 text-2xl font-semibold text-navy-900">Para proveedores</h2>
          <ul class="mt-5 flex-1 space-y-3 text-slate-700">
            @for (b of forSuppliers; track b) { <li class="flex gap-2.5"><svg lucideBadgeCheck size="18" class="mt-0.5 shrink-0 text-success-600" aria-hidden="true"></svg>{{ b }}</li> }
          </ul>
          <a [href]="suppliersUrl + '/registro'" class="mt-8 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 font-semibold text-white hover:bg-navy-800">
            Registrarme gratis <svg lucideArrowRight size="17" aria-hidden="true"></svg>
          </a>
        </article>
      </section>

      <!-- Preguntas frecuentes (CA-5) -->
      <section id="preguntas" aria-labelledby="faq-title" class="border-t border-slate-200 bg-white">
        <div class="mx-auto max-w-3xl px-5 py-20 md:py-24">
          <h2 id="faq-title" class="text-3xl font-semibold tracking-tight text-navy-900 sm:text-4xl">Preguntas frecuentes</h2>
          <div class="mt-10 divide-y divide-slate-200 border-y border-slate-200">
            @for (f of faqs; track f.q) {
              <details class="group py-5">
                <summary class="flex list-none items-center justify-between gap-4 text-left text-lg font-medium text-navy-900 [&::-webkit-details-marker]:hidden">
                  {{ f.q }} <svg lucideChevronDown size="20" class="shrink-0 text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true"></svg>
                </summary>
                <p class="mt-3 leading-7 text-slate-600">{{ f.a }}</p>
              </details>
            }
          </div>
        </div>
      </section>
    </main>

    <footer class="bg-navy-900 text-slate-300">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-10">
        <p class="text-lg font-semibold text-white">Sonder</p>
        <nav aria-label="Accesos" class="flex flex-wrap gap-6 text-sm">
          <a routerLink="/iniciar-sesion" class="hover:text-white">Iniciar sesión</a>
          <a [href]="suppliersUrl + '/registro'" class="hover:text-white">Registro de proveedores</a>
        </nav>
        <p class="w-full text-xs text-slate-500">© {{ year }} Sonder</p>
      </div>
    </footer>
  `,
})
export class HomePage {
  protected readonly businessUrl = environment.businessUrl;
  protected readonly suppliersUrl = environment.suppliersUrl;
  protected readonly year = new Date().getFullYear();

  protected readonly mockBars = [
    { name: 'Blancos del Centro', total: '$51,643.20', pct: 86, days: '8 días', best: true },
    { name: 'Textiles Bajío', total: '$54,496.80', pct: 91, days: '3 días · más rápida', best: false },
    { name: 'Amenidades Premium', total: '$60,204.00', pct: 100, days: '5 días · arriba de lo estimado', best: false },
  ];

  protected readonly steps: Step[] = [
    { title: 'Pedir', text: 'Desde el celular, alguien pide lo que necesita. O compras lo anota si se lo piden en persona.', who: 'Cualquier empleado' },
    { title: 'Autorizar', text: 'El administrador aprueba, rechaza con un motivo o pide cambios.', who: 'Administrador' },
    { title: 'Pedir precios', text: 'Compras envía la solicitud a varios proveedores con una fecha límite.', who: 'Compras' },
    { title: 'Comparar y elegir', text: 'Las cotizaciones llegan lado a lado. Compras elige y genera la orden.', who: 'Compras' },
    { title: 'Recibir', text: 'El proveedor entrega y compras registra lo que llegó. Todos reciben el aviso.', who: 'Proveedor y compras' },
  ];

  protected readonly comparePoints = [
    { icon: 'verdict', title: 'La respuesta en una frase', text: 'Cuál es la más barata, por cuánto le gana a la siguiente y cuál entrega más rápido.' },
    { icon: 'bars', title: 'Diferencias de un vistazo', text: 'Barras de precio y entrega, con tu presupuesto marcado. Por artículo ves cuánto más cobra cada proveedor.' },
    { icon: 'you', title: 'Sonder no elige por ti', text: 'Te da la información clara; tú decides y dejas el motivo en el historial.' },
  ];

  protected readonly forCompanies = [
    'Solicitudes ordenadas, con aprobación antes de gastar.',
    'Cotizaciones comparadas automáticamente, incluso las que te dan por teléfono.',
    'Órdenes de compra y recepciones con historial de quién hizo qué.',
    'Avisos para cada persona cuando le toca actuar.',
    'Sirve para cualquier giro: oficinas, hoteles, restaurantes, construcción, talleres.',
  ];

  protected readonly forSuppliers = [
    'Recibe solicitudes de cotización de tus clientes en un solo lugar.',
    'Cotiza en minutos: el total se calcula solo.',
    'Sabe si ganaste y sigue tus órdenes de compra hasta la entrega.',
    'Aparece en el directorio para que nuevas empresas te encuentren.',
    'Sin costo.',
  ];

  protected readonly faqs: Faq[] = [
    { q: '¿Cuánto cuesta para los proveedores?', a: 'Nada. Registrarte, cotizar y recibir órdenes de compra es gratis.' },
    { q: '¿Mis proveedores necesitan una cuenta en Sonder?', a: 'No es obligatorio. Si un proveedor no quiere usar Sonder, compras anota su cotización (por teléfono, WhatsApp o correo) y compite igual que las demás.' },
    { q: '¿Quién puede hacer qué?', a: 'Hay tres roles: el administrador configura la empresa y autoriza; compras cotiza, compara y hace pedidos; los solicitantes piden lo que necesitan. Una persona puede tener más de un rol.' },
    { q: '¿Otras empresas pueden ver mis datos?', a: 'No. Cada empresa solo ve su propia información. Los proveedores solo ven las solicitudes de cotización que les enviaste, nunca los precios de otros proveedores.' },
    { q: '¿En qué dispositivos funciona?', a: 'En cualquier navegador de computadora o tableta. Los empleados que piden material también tienen la app del celular.' },
    { q: '¿Es difícil de aprender?', a: 'Cada pantalla tiene un botón "¿Cómo funciona?" con los pasos, y las palabras de compras tienen una explicación al pasar el mouse.' },
  ];
}
