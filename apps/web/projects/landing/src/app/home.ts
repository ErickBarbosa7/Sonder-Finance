import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { LucideArrowRight, LucideChevronDown } from '@lucide/angular';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AccessModal } from './access/access-modal';
import { AccessRequest, AccountType, accessFromRoute } from './access/access-state';
import { AUDIENCES, AUDIENCES_TITLE, CLOSING, FAQS, FAQ_TITLE, HERO, PREVIEW, QUOTATIONS } from './home-content';

const MONEY = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2 });
const DISPLAY = 'font-bold text-balance';
const H2_STYLE = 'font-size: clamp(2rem, 3.6vw, 3rem); letter-spacing: -0.035em; line-height: 1.08; color: var(--as-text);';

/** Specs 020, 032, 064 y 066 · Landing pública de Sonder, en azul de marca. */
@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LucideArrowRight, LucideChevronDown, AccessModal],
  host: { style: 'display: block; background: var(--as-bg);' },
  template: `
    <a href="#contenido"
      class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:px-4 focus:py-2 focus:text-sm font-medium"
      style="background: var(--as-card); color: var(--as-text); border: 1px solid var(--as-border);">Saltar al contenido</a>

    <header class="fixed inset-x-0 top-0 z-40 flex h-16 items-center"
      style="background: var(--as-glass); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); border-bottom: 1px solid var(--as-glass-border);">
      <nav aria-label="Principal" class="mx-auto flex h-full w-full max-w-[1200px] items-center justify-between gap-4 px-5 lg:px-10">
        <a routerLink="/" class="shrink-0 font-bold" style="color: var(--as-text); font-size: 1.0625rem; letter-spacing: -0.025em;">Sonder</a>
        <div class="hidden items-center gap-7 text-sm font-medium md:flex">
          @for (a of audiences; track a.id) {
            <a [href]="'#' + a.id" (click)="jump($event, a.id)" class="sd-link transition-colors" style="color: var(--as-text-secondary);">{{ a.title }}</a>
          }
          <a href="#preguntas" class="sd-link transition-colors" style="color: var(--as-text-secondary);">Preguntas</a>
        </div>
        <div class="flex shrink-0 items-center gap-2">
          <button type="button" (click)="open('entrar', 'business')"
            class="sd-btn-ghost inline-flex h-9 items-center px-4 text-sm font-medium transition-all"
            style="border-radius: 999px; color: var(--as-text);">Iniciar sesión</button>
          <button type="button" (click)="open('crear', 'business')"
            class="sd-btn-primary hidden h-9 items-center px-4 text-sm font-semibold transition-all sm:inline-flex"
            style="background: var(--as-accent); color: var(--as-accent-text); border-radius: 999px;">Crear cuenta</button>
        </div>
      </nav>
    </header>

    <main id="contenido">
      <section id="inicio" aria-labelledby="hero-title" class="pt-16">
        <div class="mx-auto grid w-full max-w-[1200px] items-center gap-14 px-5 py-20 lg:grid-cols-[1fr_1.1fr] lg:px-10 lg:py-28">
          <div>
            <h1 id="hero-title" class="${DISPLAY}"
              style="font-size: clamp(2.75rem, 5.4vw, 4.6rem); letter-spacing: -0.045em; line-height: 1; color: var(--as-text);">{{ hero.title }}</h1>
            <p class="mt-6" style="color: var(--as-text-secondary); font-size: 1.125rem; line-height: 1.6; max-width: 38ch;">{{ hero.text }}</p>
            <div class="mt-9 flex flex-wrap items-center gap-3">
              <button type="button" (click)="open('crear', 'business')"
                class="sd-btn-primary inline-flex h-12 items-center gap-2 px-7 text-[15px] font-semibold transition-all"
                style="background: var(--as-accent); color: var(--as-accent-text); border-radius: 999px;">
                {{ hero.primary }} <svg lucideArrowRight size="16" aria-hidden="true"></svg>
              </button>
              <button type="button" (click)="open('crear', 'suppliers')"
                class="sd-btn-ghost inline-flex h-12 items-center px-6 text-[15px] font-semibold transition-all"
                style="border: 1px solid var(--as-border-strong); border-radius: 999px; color: var(--as-text);">{{ hero.secondary }}</button>
            </div>
          </div>

          <figure aria-label="Vista previa del comparador de cotizaciones" class="m-0"
            style="background: var(--as-card); border: 1px solid var(--as-border); border-radius: 20px; box-shadow: var(--as-shadow);">
            <figcaption class="flex items-baseline justify-between gap-3 px-6 pb-2 pt-5">
              <span class="text-sm font-semibold" style="color: var(--as-text);">{{ preview.caption }}</span>
              <span class="text-xs" style="color: var(--as-text-secondary);">{{ preview.note }}</span>
            </figcaption>
            <ul class="px-3 pb-3">
              @for (b of bars(); track b.supplier) {
                <li class="rounded-xl px-3 py-4" [style.background]="b.best ? 'var(--as-accent-soft)' : 'transparent'">
                  <div class="flex items-baseline justify-between gap-4">
                    <span class="truncate text-[15px] font-medium" style="color: var(--as-text);">{{ b.supplier }}</span>
                    <span class="tabular font-mono text-[15px]" [style.color]="b.best ? 'var(--as-accent)' : 'var(--as-text)'"
                      [style.font-weight]="b.best ? '600' : '400'">{{ b.total }}</span>
                  </div>
                  <div class="mt-2.5 h-1.5 overflow-hidden rounded-full" style="background: var(--as-surface);" aria-hidden="true">
                    <div class="h-full rounded-full" [style.width.%]="b.pct"
                      [style.background]="b.best ? 'var(--as-accent)' : 'var(--as-border-strong)'"></div>
                  </div>
                  <p class="mt-2 flex flex-wrap gap-x-3 text-xs" style="color: var(--as-text-secondary);">
                    <span>{{ b.days }} {{ preview.days }}</span>
                    @if (b.best) { <span class="font-semibold" style="color: var(--as-accent);">{{ preview.cheapest }}</span> }
                    @if (b.fastest) { <span class="font-semibold" style="color: var(--as-text);">{{ preview.fastest }}</span> }
                  </p>
                </li>
              }
            </ul>
          </figure>
        </div>
      </section>

      <section aria-labelledby="audiences-title" style="background: var(--as-surface);">
        <div class="mx-auto max-w-[1200px] px-5 py-24 lg:px-10">
          <h2 id="audiences-title" class="${DISPLAY}" style="${H2_STYLE} max-width: 20ch;">{{ audiencesTitle }}</h2>
          <div class="mt-12 grid gap-5 md:grid-cols-2">
            @for (a of audiences; track a.id) {
              <article [id]="a.id" [class.sd-target-on]="highlighted() === a.id" class="flex scroll-mt-32 flex-col rounded-[20px] p-8 transition-[border-color,box-shadow] duration-300 lg:p-10"
                style="background: var(--as-card); border: 1px solid var(--as-border);">
                <h3 class="text-xl font-semibold" style="color: var(--as-text); letter-spacing: -0.02em;">{{ a.title }}</h3>
                <p class="mt-3 flex-1 leading-relaxed" style="color: var(--as-text-secondary); font-size: 1rem;">{{ a.text }}</p>
                <button type="button" (click)="open('crear', a.type)"
                  class="sd-link mt-8 inline-flex items-center gap-2 self-start text-sm font-semibold transition-colors"
                  style="color: var(--as-accent);">{{ a.action }} <svg lucideArrowRight size="15" aria-hidden="true"></svg></button>
              </article>
            }
          </div>
        </div>
      </section>

      <section id="preguntas" aria-labelledby="faq-title" class="scroll-mt-16">
        <div class="mx-auto max-w-3xl px-5 py-24 lg:px-10">
          <h2 id="faq-title" class="${DISPLAY}" style="${H2_STYLE}">{{ faqTitle }}</h2>
          <div class="mt-10" style="border-top: 1px solid var(--as-border);">
            @for (f of faqs; track f.q) {
              <details class="group" style="border-bottom: 1px solid var(--as-border);">
                <summary class="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left text-base font-semibold [&::-webkit-details-marker]:hidden"
                  style="color: var(--as-text);">
                  {{ f.q }}
                  <svg lucideChevronDown size="18" aria-hidden="true" class="shrink-0 transition-transform group-open:rotate-180" style="color: var(--as-text-secondary);"></svg>
                </summary>
                <p class="pb-5 leading-7" style="color: var(--as-text-secondary); font-size: 0.9375rem;">{{ f.a }}</p>
              </details>
            }
          </div>
        </div>
      </section>

      <section aria-labelledby="closing-title" class="px-5 pb-24 lg:px-10">
        <div class="mx-auto flex max-w-[1200px] flex-col items-start gap-8 rounded-[28px] px-8 py-14 md:flex-row md:items-center md:justify-between lg:px-14"
          style="background: var(--as-accent); color: var(--as-accent-text);">
          <h2 id="closing-title" class="${DISPLAY}" style="font-size: clamp(1.75rem, 3vw, 2.5rem); letter-spacing: -0.035em; line-height: 1.1; max-width: 22ch;">{{ closing.title }}</h2>
          <button type="button" (click)="open('crear', 'business')"
            class="inline-flex h-12 shrink-0 items-center gap-2 px-7 text-[15px] font-semibold transition-transform active:scale-[0.97]"
            style="background: var(--as-card); color: var(--as-text); border-radius: 999px;">
            {{ closing.action }} <svg lucideArrowRight size="16" aria-hidden="true"></svg>
          </button>
        </div>
      </section>
    </main>

    <footer style="border-top: 1px solid var(--as-border);">
      <div class="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-6 px-5 py-10 lg:px-10">
        <p class="font-bold" style="color: var(--as-text); letter-spacing: -0.025em;">Sonder</p>
        <nav aria-label="Pie" class="flex flex-wrap gap-6 text-sm">
          <a routerLink="/privacidad" class="sd-link transition-colors" style="color: var(--as-text-secondary);">Privacidad</a>
          <a routerLink="/eliminar-cuenta" class="sd-link transition-colors" style="color: var(--as-text-secondary);">Eliminar cuenta</a>
        </nav>
        <p class="w-full text-xs" style="color: var(--as-text-secondary);">© {{ year }} Sonder</p>
      </div>
    </footer>

    <app-access-modal [(request)]="access" />
  `,
})
export class HomePage {
  protected readonly year = new Date().getFullYear();
  protected readonly hero = HERO;
  protected readonly preview = PREVIEW;
  protected readonly audiencesTitle = AUDIENCES_TITLE;
  protected readonly audiences = AUDIENCES;
  protected readonly faqTitle = FAQ_TITLE;
  protected readonly faqs = FAQS;
  protected readonly closing = CLOSING;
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

  /** Spec 066 · CA-5: el id de la tarjeta a la que se saltó desde el menú. */
  protected readonly highlighted = signal<string | null>(null);

  /** Spec 066 · CA-5: desplaza suave hasta la tarjeta y la resalta; respeta "reducir movimiento". */
  protected jump(event: Event, id: string) {
    event.preventDefault();
    const target = document.getElementById(id);
    if (!target) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    this.highlighted.set(null);
    requestAnimationFrame(() => this.highlighted.set(id));
  }

  protected open(view: AccessRequest['view'], type: AccountType) { this.access.set({ view, type }); }

  private readonly sorted = computed(() => [...QUOTATIONS].sort((a, b) => a.total - b.total));

  protected readonly bars = computed(() => {
    const sorted = this.sorted();
    const best = sorted[0]!;
    const fastest = [...QUOTATIONS].sort((a, b) => a.days - b.days)[0]!;
    const max = Math.max(...QUOTATIONS.map((q) => q.total));
    return sorted.map((q) => ({
      supplier: q.supplier,
      total: MONEY.format(q.total),
      pct: Math.round((q.total / max) * 100),
      days: q.days,
      best: q === best,
      fastest: q === fastest,
    }));
  });
}
