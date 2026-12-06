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
          <a href="#como-funciona" class="whitespace-nowrap transition-colors sd-link" style="color: var(--as-text-secondary);">Cómo funciona</a>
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
                  Ejemplo · Blancos y sábanas · 3 cotizaciones
                </p>
                <span class="text-xs font-medium" style="color: var(--as-text-secondary);">Total con IVA</span>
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
                        [style.color]="b.best ? 'var(--as-accent)' : 'var(--as-text-secondary)'"
                      >{{ b.diff }}</p>
                    </li>
                  }
                </ul>
              </div>
            </div>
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
            Cada compra sigue el mismo camino.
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
          <a routerLink="/privacidad" class="transition-colors sd-link" style="color: var(--as-text-secondary);">Privacidad</a>
          <a routerLink="/eliminar-cuenta" class="transition-colors sd-link" style="color: var(--as-text-secondary);">Eliminar cuenta</a>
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
  private readonly sorted = computed(() => [...QUOTATIONS].sort((a, b) => a.total - b.total));
  private readonly best = computed(() => this.sorted()[0]!);
  private readonly fastest = computed(() => [...QUOTATIONS].sort((a, b) => a.days - b.days)[0]!);
  private readonly maxTotal = computed(() => Math.max(...QUOTATIONS.map((q) => q.total)));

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
      };
    });
  });

  protected readonly steps: Step[] = [
    {
      title: 'Pedir y autorizar',
      text: 'Alguien pide lo que necesita y el administrador lo aprueba antes de gastar.',
      who: 'Empleado y administrador',
    },
    {
      title: 'Pedir precios y comparar',
      text: 'Compras pide cotizaciones a varios proveedores y las ve lado a lado.',
      who: 'Compras',
    },
    {
      title: 'Recibir',
      text: 'El proveedor entrega y compras registra lo que llegó. Todos reciben el aviso.',
      who: 'Proveedor y compras',
    },
  ];

  protected readonly faqs: Faq[] = [
    {
      q: '¿Cuánto cuesta para los proveedores?',
      a: 'Nada. Registrarte, cotizar y recibir órdenes de compra es gratis.',
    },
    {
      q: '¿Mis proveedores necesitan una cuenta en Sonder?',
      a: 'No es obligatorio. Si un proveedor no quiere usar Sonder, compras anota su cotización y compite igual que las demás.',
    },
    {
      q: '¿Otras empresas pueden ver mis datos?',
      a: 'No. Cada empresa solo ve su propia información. Los proveedores nunca ven los precios de otros proveedores.',
    },
  ];
}
