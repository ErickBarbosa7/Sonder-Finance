import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { LucideArrowRight, LucideChevronDown } from '@lucide/angular';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AccessModal } from './access/access-modal';
import { AccessRequest, AccountType, accessFromRoute } from './access/access-state';

interface Step {
  who: string;
  title: string;
  text: string;
}
interface Faq {
  q: string;
  a: string;
}
interface Quotation {
  supplier: string;
  total: number;
  days: number;
}

const MONEY = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  minimumFractionDigits: 2,
});
const ESTIMATED = 55000;
const QUOTATIONS: Quotation[] = [
  { supplier: 'Blancos del Centro', total: 51643.2, days: 8 },
  { supplier: 'Textiles Bajío', total: 54496.8, days: 3 },
  { supplier: 'Amenidades Premium', total: 60204.0, days: 5 },
];

function money(value: number): string {
  return MONEY.format(value);
}

/** Specs 018 y 020 · Landing pública de Sonder — sistema Alpine Sage. */
@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LucideArrowRight, LucideChevronDown, AccessModal],
  host: { style: 'display: block; background: var(--as-bg);' },
  template: `
    <a
      href="#contenido"
      class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:px-4 focus:py-2 focus:text-sm font-medium"
      style="background: var(--as-card); color: var(--as-text); border: 1px solid var(--as-border);"
    >Saltar al contenido</a>

    <!-- ── HEADER: 64 px · glassmorphism · 3 zonas ──────────────────────── -->
    <header
      class="fixed inset-x-0 top-0 z-40 flex h-16 items-center"
      style="background: var(--as-glass); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); border-bottom: 1px solid var(--as-glass-border);"
    >
      <nav
        aria-label="Principal"
        class="mx-auto flex h-full w-full max-w-[1360px] items-center justify-between gap-4 px-5 lg:px-12"
      >
        <!-- Zona 1 — marca -->
        <a
          routerLink="/"
          class="shrink-0 font-bold whitespace-nowrap"
          style="color: var(--as-text); font-size: 1.0625rem; letter-spacing: -0.025em;"
        >Sonder</a>

        <!-- Zona 2 — navegación -->
        <div class="hidden items-center gap-6 text-sm font-medium md:flex" style="color: var(--as-text-secondary);">
          <a href="#comparador" class="whitespace-nowrap transition-colors sd-link" style="color: var(--as-text-secondary);">Comparador</a>
          <a href="#como-funciona" class="whitespace-nowrap transition-colors sd-link" style="color: var(--as-text-secondary);">Cómo funciona</a>
          <a href="#proveedores" class="whitespace-nowrap transition-colors sd-link" style="color: var(--as-text-secondary);">Proveedores</a>
          <a href="#preguntas" class="whitespace-nowrap transition-colors sd-link" style="color: var(--as-text-secondary);">Preguntas</a>
        </div>

        <!-- Zona 3 — acción -->
        <details class="relative shrink-0" #loginDropdown>
          <summary
            class="inline-flex h-9 cursor-pointer list-none items-center gap-1.5 px-4 text-sm font-medium transition-all [&::-webkit-details-marker]:hidden"
            style="border: 1px solid var(--as-border-strong); border-radius: 999px; background: var(--as-surface); color: var(--as-text); white-space: nowrap;"
          >
            Iniciar sesión
            <svg lucideChevronDown size="14" aria-hidden="true" style="color: var(--as-text-secondary);"></svg>
          </summary>
          <div
            class="absolute right-0 top-full z-50 mt-2 w-60 rounded-xl p-1"
            style="background: var(--as-card); border: 1px solid var(--as-border); box-shadow: var(--as-shadow);"
          >
            <button
              type="button"
              (click)="openModal('business', loginDropdown)"
              class="sd-dropdown-item block w-full rounded-lg px-3 py-2 text-left text-sm transition-colors"
              style="color: var(--as-text-secondary);"
            >Entrar como empresa</button>
            <button
              type="button"
              (click)="openModal('suppliers', loginDropdown)"
              class="sd-dropdown-item block w-full rounded-lg px-3 py-2 text-left text-sm transition-colors"
              style="color: var(--as-text-secondary);"
            >Entrar como proveedor</button>
          </div>
        </details>
      </nav>
    </header>

    <main id="contenido">
      <!-- ── HERO: asimétrico · min 100dvh ──────────────────────────────── -->
      <section
        id="comparador"
        aria-labelledby="hero-title"
        class="relative flex min-h-dvh items-center pt-16"
        style="background: var(--as-bg);"
      >
        <!-- textura de cuadrícula sutil -->
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-0"
          style="background-image: linear-gradient(to right, rgba(17,22,20,.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,22,20,.045) 1px, transparent 1px); background-size: 48px 48px;"
        ></div>

        <div class="relative mx-auto w-full max-w-[1360px] px-5 py-16 lg:px-12 lg:py-24">
          <div class="grid items-center gap-14 lg:grid-cols-[1fr_1.05fr]">

            <!-- Izquierda: copy + CTAs -->
            <div>
              <p
                class="text-xs font-medium uppercase tracking-[0.18em]"
                style="color: var(--as-accent);"
              >Compras entre empresas y proveedores</p>

              <h1
                id="hero-title"
                class="mt-4 text-balance font-bold"
                style="font-size: clamp(3rem, 5.5vw, 5.1rem); letter-spacing: -0.04em; line-height: 0.99; color: var(--as-text);"
              >
                Pide, autoriza y compara cotizaciones antes de gastar.
              </h1>

              <p
                class="mt-5"
                style="color: var(--as-text-secondary); font-size: 17.5px; line-height: 1.55; max-width: 42ch;"
              >
                Sonder reúne solicitudes, aprobaciones y propuestas de proveedores en un solo lugar.
                Tú decides con los datos enfrente.
              </p>

              <div class="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  (click)="open('crear', 'business')"
                  class="sd-btn-primary inline-flex h-11 items-center gap-2 px-6 text-sm font-semibold transition-all"
                  style="background: var(--as-accent); color: var(--as-accent-text); border-radius: 999px; white-space: nowrap;"
                >
                  Crear cuenta de empresa <svg lucideArrowRight size="16" aria-hidden="true"></svg>
                </button>
                <button
                  type="button"
                  (click)="open('crear', 'suppliers')"
                  class="sd-btn-ghost inline-flex h-11 items-center gap-2 px-6 text-sm font-semibold transition-all"
                  style="border: 1px solid var(--as-border-strong); border-radius: 999px; color: var(--as-text); white-space: nowrap; background: transparent;"
                >
                  Crear cuenta de proveedor
                </button>
              </div>

              <p class="mt-4 text-sm" style="color: var(--as-text-secondary);">
                ¿Ya tienes cuenta?
                <button
                  type="button"
                  (click)="open('entrar', 'business')"
                  class="font-medium transition-colors sd-link"
                  style="color: var(--as-accent);"
                >Inicia sesión</button>
                · Para proveedores es gratis.
              </p>
            </div>

            <!-- Derecha: artefacto comparador -->
            <div
              aria-label="Vista previa del comparador de cotizaciones"
              style="background: var(--as-card); border: 1px solid var(--as-border); border-radius: 12px; box-shadow: var(--as-shadow);"
            >
              <!-- cabecera de tarjeta -->
              <div
                class="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5"
                style="border-bottom: 1px solid var(--as-border);"
              >
                <p class="text-sm font-semibold" style="color: var(--as-text);">
                  Blancos y sábanas · 3 cotizaciones
                </p>
                <span class="text-xs font-medium" style="color: var(--as-text-secondary);">Total con IVA</span>
              </div>

              <!-- KPIs: 4 métricas -->
              <div class="grid grid-cols-2 sd-divide-x sm:grid-cols-4" style="border-bottom: 1px solid var(--as-border);">
                @for (k of kpis(); track k.label) {
                  <div class="px-4 py-4" style="border-right: 1px solid var(--as-border);">
                    <p class="text-xs" style="color: var(--as-text-secondary);">{{ k.label }}</p>
                    <p class="mt-1.5 font-semibold font-mono tabular" style="color: var(--as-text); font-size: 1.0625rem;">{{ k.value }}</p>
                    <p class="mt-0.5 truncate text-[11px]" style="color: var(--as-text-secondary);" [title]="k.note">{{ k.note }}</p>
                  </div>
                }
              </div>

              <!-- veredicto -->
              <div class="px-5 py-4" style="border-bottom: 1px solid var(--as-border);">
                <p class="text-sm font-semibold font-mono tabular" style="color: var(--as-text);">{{ verdict().headline }}</p>
                <p class="mt-1 text-xs font-mono tabular" style="color: var(--as-text-secondary);">{{ verdict().gap }}</p>
                <p class="mt-0.5 text-xs font-mono tabular" style="color: var(--as-text-secondary);">{{ verdict().speed }}</p>
              </div>

              <!-- tabla de barras -->
              <div class="px-5 py-4">
                <div
                  class="hidden grid-cols-[minmax(9rem,1fr)_1fr_5rem] gap-4 text-[11px] uppercase tracking-wide sm:grid"
                  style="color: var(--as-text-secondary); letter-spacing: 0.08em;"
                >
                  <span>Proveedor</span><span>Total con IVA</span><span class="text-right">Entrega</span>
                </div>
                <ul class="mt-2">
                  @for (b of bars(); track b.supplier) {
                    <li
                      class="grid gap-x-4 gap-y-1 py-3 sm:grid-cols-[minmax(9rem,1fr)_1fr_5rem] sm:items-center"
                      style="border-bottom: 1px solid var(--as-border);"
                    >
                      <span class="truncate text-sm font-medium" style="color: var(--as-text);">{{ b.supplier }}</span>
                      <div class="flex items-center gap-3">
                        <div class="relative h-2 flex-1 overflow-hidden rounded-sm" style="background: var(--as-surface);" aria-hidden="true">
                          <div
                            class="absolute inset-y-0 left-0 rounded-sm"
                            [style.width.%]="b.pct"
                            [style.background]="b.best ? 'var(--as-accent)' : 'var(--as-surface-elevated)'"
                          ></div>
                          <div
                            class="absolute -inset-y-2 border-l border-dashed"
                            [style.left.%]="estimatePct()"
                            style="border-color: var(--as-border-strong);"
                          ></div>
                        </div>
                        <span
                          class="tabular w-28 shrink-0 text-right text-sm font-mono"
                          [style.color]="b.best ? 'var(--as-accent)' : 'var(--as-text)'"
                          [style.font-weight]="b.best ? '600' : '400'"
                        >{{ b.total }}</span>
                      </div>
                      <span
                        class="text-sm sm:text-right"
                        [style.color]="b.fastest ? 'var(--as-text)' : 'var(--as-text-secondary)'"
                        [style.font-weight]="b.fastest ? '600' : '400'"
                      >
                        {{ b.days }} días
                        @if (b.fastest) {
                          <span class="text-xs"> · más rápida</span>
                        }
                      </span>
                      <p
                        class="tabular text-xs font-mono sm:col-start-2"
                        [style.color]="b.over ? '#a53232' : b.best ? 'var(--as-accent)' : 'var(--as-text-secondary)'"
                      >{{ b.over ?? b.diff }}</p>
                    </li>
                  }
                </ul>
                <p class="tabular mt-3 text-xs font-mono" style="color: var(--as-text-secondary);">
                  <span
                    class="mr-1 inline-block h-3 -mb-0.5 border-l border-dashed"
                    style="border-color: var(--as-border-strong);"
                    aria-hidden="true"
                  ></span>
                  Línea punteada: lo estimado ({{ estimateText }}).
                </p>
              </div>
            </div>
          </div>

          <!-- tira de 3 puntos de comparación -->
          <div class="mt-16 grid gap-8 pt-10 md:grid-cols-3" style="border-top: 1px solid var(--as-border);">
            @for (p of comparePoints; track p.title; let i = $index) {
              <div class="flex gap-4">
                <span
                  class="tabular shrink-0 text-xs font-semibold font-mono pt-0.5"
                  style="color: var(--as-accent);"
                >0{{ i + 1 }}</span>
                <div>
                  <h2 class="text-sm font-semibold" style="color: var(--as-text);">{{ p.title }}</h2>
                  <p class="mt-1 text-sm leading-relaxed" style="color: var(--as-text-secondary);">{{ p.text }}</p>
                </div>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- ── CÓMO FUNCIONA ───────────────────────────────────────────────── -->
      <section id="como-funciona" aria-labelledby="como-title" style="background: var(--as-surface);">
        <div class="mx-auto max-w-[1360px] px-5 py-20 lg:px-12">
          <h2
            id="como-title"
            class="font-bold text-balance"
            style="font-size: clamp(2.35rem, 4.4vw, 3.8rem); letter-spacing: -0.035em; line-height: 1.05; color: var(--as-text);"
          >Cómo funciona</h2>
          <p
            class="mt-3"
            style="color: var(--as-text-secondary); font-size: 17.5px; line-height: 1.55; max-width: 44ch;"
          >
            Cada compra sigue el mismo camino. Todos saben en qué va y quién sigue.
          </p>
          <ol class="mt-10" style="border-top: 1px solid var(--as-border);">
            @for (s of steps; track s.title; let i = $index) {
              <li
                class="grid gap-2 py-5 sm:grid-cols-[3.5rem_1fr_auto] sm:items-baseline sm:gap-6"
                style="border-bottom: 1px solid var(--as-border);"
              >
                <span class="tabular text-sm font-semibold font-mono" style="color: var(--as-accent);">0{{ i + 1 }}</span>
                <div>
                  <h3 class="text-base font-semibold" style="color: var(--as-text);">{{ s.title }}</h3>
                  <p class="mt-1 text-sm leading-relaxed" style="color: var(--as-text-secondary);">{{ s.text }}</p>
                </div>
                <p
                  class="text-xs font-medium uppercase tracking-[0.12em] sm:text-right"
                  style="color: var(--as-text-secondary);"
                >{{ s.who }}</p>
              </li>
            }
          </ol>
        </div>
      </section>

      <!-- ── EMPRESAS / PROVEEDORES ─────────────────────────────────────── -->
      <section aria-label="Para quién es Sonder" style="background: var(--as-bg);">
        <div
          class="mx-auto grid max-w-[1360px] px-5 py-20 lg:px-12"
          style="grid-template-columns: 1fr; gap: 2.5rem;"
        >
          <div class="grid gap-10 md:grid-cols-[1fr_1px_1fr]">
            <article>
              <p class="text-xs font-medium uppercase tracking-[0.18em]" style="color: var(--as-accent);">Para empresas</p>
              <h2
                class="mt-2 font-bold tracking-tight text-balance"
                style="color: var(--as-text); font-size: 1.625rem; letter-spacing: -0.03em; line-height: 1.2;"
              >Compra con orden y con historial.</h2>
              <ul class="mt-6 text-sm leading-7 sd-divide-y" style="border-top: 1px solid var(--as-border);">
                @for (b of forCompanies; track b) {
                  <li class="py-2.5" style="color: var(--as-text-secondary);">{{ b }}</li>
                }
              </ul>
              <button
                type="button"
                (click)="open('crear', 'business')"
                class="sd-btn-primary mt-8 inline-flex h-11 items-center gap-2 px-6 text-sm font-semibold transition-all"
                style="background: var(--as-accent); color: var(--as-accent-text); border-radius: 999px; white-space: nowrap;"
              >
                Crear cuenta de empresa <svg lucideArrowRight size="16" aria-hidden="true"></svg>
              </button>
            </article>

            <!-- separador vertical -->
            <div class="hidden md:block" style="background: var(--as-border);"></div>

            <article id="proveedores" class="md:pl-6">
              <p class="text-xs font-medium uppercase tracking-[0.18em]" style="color: var(--as-accent);">Para proveedores</p>
              <h2
                class="mt-2 font-bold tracking-tight text-balance"
                style="color: var(--as-text); font-size: 1.625rem; letter-spacing: -0.03em; line-height: 1.2;"
              >Recibe pedidos y cobra más rápido.</h2>
              <ul class="mt-6 text-sm leading-7 sd-divide-y" style="border-top: 1px solid var(--as-border);">
                @for (b of forSuppliers; track b) {
                  <li class="py-2.5" style="color: var(--as-text-secondary);">{{ b }}</li>
                }
              </ul>
              <button
                type="button"
                (click)="open('crear', 'suppliers')"
                class="sd-btn-ghost mt-8 inline-flex h-11 items-center gap-2 px-6 text-sm font-semibold transition-all"
                style="border: 1px solid var(--as-border-strong); border-radius: 999px; color: var(--as-text); white-space: nowrap; background: transparent;"
              >
                Crear cuenta de proveedor, gratis <svg lucideArrowRight size="16" aria-hidden="true"></svg>
              </button>
            </article>
          </div>
        </div>
      </section>

      <!-- ── PREGUNTAS FRECUENTES ───────────────────────────────────────── -->
      <section id="preguntas" aria-labelledby="faq-title" style="background: var(--as-surface-elevated);">
        <div class="mx-auto max-w-3xl px-5 py-20 lg:px-12">
          <h2
            id="faq-title"
            class="font-bold text-balance"
            style="font-size: clamp(2.35rem, 4.4vw, 3.8rem); letter-spacing: -0.035em; line-height: 1.05; color: var(--as-text);"
          >Preguntas frecuentes</h2>
          <div class="mt-10" style="border-top: 1px solid var(--as-border);">
            @for (f of faqs; track f.q) {
              <details class="group" style="border-bottom: 1px solid var(--as-border);">
                <summary
                  class="flex list-none cursor-pointer items-center justify-between gap-4 py-5 text-left text-base font-semibold [&::-webkit-details-marker]:hidden"
                  style="color: var(--as-text);"
                >
                  {{ f.q }}
                  <svg
                    lucideChevronDown
                    size="18"
                    class="shrink-0 transition-transform group-open:rotate-180"
                    aria-hidden="true"
                    style="color: var(--as-text-secondary);"
                  ></svg>
                </summary>
                <p class="pb-5 leading-7" style="color: var(--as-text-secondary); font-size: 0.9375rem;">{{ f.a }}</p>
              </details>
            }
          </div>
        </div>
      </section>
    </main>

    <!-- ── FOOTER ─────────────────────────────────────────────────────────── -->
    <footer style="background: var(--as-surface); border-top: 1px solid var(--as-border);">
      <div class="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-6 px-5 py-10 lg:px-12">
        <p class="font-bold" style="color: var(--as-text); letter-spacing: -0.025em;">Sonder</p>
        <nav aria-label="Accesos" class="flex flex-wrap gap-6 text-sm" style="color: var(--as-text-secondary);">
          <button type="button" (click)="open('entrar', 'business')" class="transition-colors sd-link" style="color: var(--as-text-secondary);">Iniciar sesión</button>
          <button type="button" (click)="open('crear', 'suppliers')" class="transition-colors sd-link" style="color: var(--as-text-secondary);">Crear cuenta de proveedor</button>
        </nav>
        <p class="w-full text-xs" style="color: var(--as-text-secondary);">© {{ year }} Sonder</p>
      </div>
    </footer>

    <app-access-modal [(request)]="access" />
  `,
})
export class HomePage {
  protected readonly year = new Date().getFullYear();
  private readonly router = inject(Router);
  private readonly fromRoute = accessFromRoute(
    inject(ActivatedRoute).snapshot.routeConfig?.path ?? '',
    inject(ActivatedRoute).snapshot.queryParams,
  );
  protected readonly access = signal<AccessRequest | null>(this.fromRoute);

  /** CA-9: si el modal se abrió desde /iniciar-sesion, /crear-cuenta, etc., al cerrarlo la URL vuelve a la raíz. */
  private readonly _closeToRoot = effect(() => {
    if (this.access() === null && this.fromRoute) void this.router.navigateByUrl('/', { replaceUrl: true });
  });

  protected open(view: AccessRequest['view'], type: AccountType) { this.access.set({ view, type }); }

  protected openModal(app: AccountType, dropdown: HTMLDetailsElement) {
    dropdown.removeAttribute('open');
    this.open('entrar', app);
  }
  protected readonly money = money;
  protected readonly estimateText = money(ESTIMATED);

  private readonly sorted = computed(() => [...QUOTATIONS].sort((a, b) => a.total - b.total));
  private readonly best = computed(() => this.sorted()[0]!);
  private readonly fastest = computed(() => [...QUOTATIONS].sort((a, b) => a.days - b.days)[0]!);
  private readonly maxTotal = computed(() => Math.max(...QUOTATIONS.map((q) => q.total)));

  protected readonly estimatePct = computed(() => ((ESTIMATED / this.maxTotal()) * 1000) / 10);

  protected readonly kpis = computed(() => [
    { label: 'Respuestas', value: `${QUOTATIONS.length} de 3`, note: 'Todos los invitados' },
    { label: 'Mejor total', value: money(this.best().total), note: 'IVA incluido' },
    {
      label: 'Contra lo estimado',
      value: `−${money(ESTIMATED - this.best().total)}`,
      note: `Ahorro vs ${this.estimateText}`,
    },
    {
      label: 'Entrega más rápida',
      value: `${this.fastest().days} días`,
      note: this.fastest().supplier,
    },
  ]);

  protected readonly verdict = computed(() => {
    const best = this.best();
    const second = this.sorted()[1]!;
    const fastest = this.fastest();
    const gap = second.total - best.total;
    return {
      headline: `${best.supplier} es la más barata: ${money(best.total)}`,
      gap: `${money(gap)} menos (${((gap / second.total) * 100).toFixed(1)}%) que ${second.supplier}.`,
      speed: `${fastest.supplier} entrega en ${fastest.days} días, por ${money(fastest.total - best.total)} más.`,
    };
  });

  protected readonly bars = computed(() => {
    const best = this.best();
    const fastest = this.fastest();
    const max = this.maxTotal();
    return this.sorted().map((q) => {
      const gap = q.total - best.total;
      return {
        supplier: q.supplier,
        total: money(q.total),
        pct: Math.round((q.total / max) * 100),
        days: q.days,
        best: q.supplier === best.supplier,
        fastest: q.supplier === fastest.supplier,
        diff:
          gap === 0
            ? 'La más barata'
            : `+${money(gap)} · ${((gap / best.total) * 100).toFixed(1)}% vs mejor`,
        over: q.total > ESTIMATED ? `+${money(q.total - ESTIMATED)} sobre lo estimado` : null,
      };
    });
  });

  protected readonly comparePoints = [
    {
      title: 'La respuesta en una frase',
      text: 'Cuál es la más barata, por cuánto le gana a la siguiente y cuál entrega más rápido.',
    },
    {
      title: 'Diferencias de un vistazo',
      text: 'Barras de total y entrega, con lo estimado marcado. Por proveedor ves cuánto más cobra.',
    },
    {
      title: 'Sonder no elige por ti',
      text: 'Te da la información clara; tú decides y dejas el motivo en el historial.',
    },
  ];

  protected readonly steps: Step[] = [
    {
      title: 'Pedir',
      text: 'Desde el celular, alguien pide lo que necesita. O compras lo anota si se lo piden en persona.',
      who: 'Cualquier empleado',
    },
    {
      title: 'Autorizar',
      text: 'El administrador aprueba, rechaza con un motivo o pide cambios.',
      who: 'Administrador',
    },
    {
      title: 'Pedir precios',
      text: 'Compras envía la solicitud a varios proveedores con una fecha límite.',
      who: 'Compras',
    },
    {
      title: 'Comparar y elegir',
      text: 'Las cotizaciones llegan lado a lado. Compras elige y genera la orden.',
      who: 'Compras',
    },
    {
      title: 'Recibir',
      text: 'El proveedor entrega y compras registra lo que llegó. Todos reciben el aviso.',
      who: 'Proveedor y compras',
    },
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
    {
      q: '¿Cuánto cuesta para los proveedores?',
      a: 'Nada. Registrarte, cotizar y recibir órdenes de compra es gratis.',
    },
    {
      q: '¿Mis proveedores necesitan una cuenta en Sonder?',
      a: 'No es obligatorio. Si un proveedor no quiere usar Sonder, compras anota su cotización (por teléfono, WhatsApp o correo) y compite igual que las demás.',
    },
    {
      q: '¿Quién puede hacer qué?',
      a: 'Hay tres roles: el administrador configura la empresa y autoriza; compras cotiza, compara y hace pedidos; los solicitantes piden lo que necesitan. Una persona puede tener más de un rol.',
    },
    {
      q: '¿Otras empresas pueden ver mis datos?',
      a: 'No. Cada empresa solo ve su propia información. Los proveedores solo ven las solicitudes de cotización que les enviaste, nunca los precios de otros proveedores.',
    },
    {
      q: '¿En qué dispositivos funciona?',
      a: 'En cualquier navegador de computadora o tableta. Los empleados que piden material también tienen la app del celular.',
    },
    {
      q: '¿Es difícil de aprender?',
      a: 'Cada pantalla tiene un botón "¿Cómo funciona?" con los pasos, y las palabras de compras tienen una explicación al pasar el mouse.',
    },
  ];
}
