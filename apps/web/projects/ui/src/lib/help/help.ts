import {
  ChangeDetectionStrategy, Component, ElementRef, Injectable, InjectionToken, computed, inject, input, signal, viewChild,
} from '@angular/core';
import { LucideArrowRight, LucideCircleHelp, LucideX } from '@lucide/angular';
import { AuthStore } from '../auth/auth.store';

/** Spec 014 · Ayuda en pantalla. */
export interface HelpTopic {
  title: string;
  /** 3 a 5 pasos en lenguaje sencillo (CA-1). */
  steps: string[];
  /** "Qué hacer ahora". */
  next: string;
}

/** Contenido de ayuda por app (un solo archivo `help-content.ts` por app). */
export const HELP_CONTENT = new InjectionToken<Record<string, HelpTopic>>('HELP_CONTENT');

/** Glosario compartido para los "?" (CA-3). Una o dos frases, sin siglas sin explicar. */
export const GLOSSARY: Record<string, { term: string; text: string }> = {
  solicitud: { term: 'Solicitud de compra', text: 'Es el pedido de un empleado: qué necesita, cuánto y para cuándo. Un administrador la aprueba o la rechaza.' },
  cotizacion: { term: 'Cotización', text: 'Es la propuesta de precio de un proveedor: cuánto cobra por cada artículo, en cuántos días entrega y cómo se paga.' },
  solicitud_cotizacion: { term: 'Solicitud de cotización', text: 'Es cuando pides precios a varios proveedores por lo mismo, para comparar y elegir el mejor.' },
  orden_compra: { term: 'Orden de compra', text: 'Es el pedido formal al proveedor elegido. Al recibirla, el proveedor sabe que ya le compraste.' },
  iva: { term: 'IVA', text: 'Impuesto al Valor Agregado. En México suele ser 16% y se suma al subtotal para obtener el total.' },
  vigencia: { term: 'Vigencia', text: 'Fecha hasta la que el proveedor respeta su precio. Después de esa fecha puede cambiarlo.' },
  pago: { term: 'Condiciones de pago', text: 'Cómo y cuándo se le paga al proveedor. Por ejemplo: de contado, o a 30 días después de entregar.' },
  adjudicar: { term: 'Elegir proveedor', text: 'Es decidir a qué proveedor le compras. Sonder avisa a todos los que cotizaron y descarta las demás cotizaciones.' },
  estimado: { term: 'Estimado', text: 'Lo que quien pidió calculó que costaría. Sirve para saber si las cotizaciones están dentro del presupuesto.' },
  recepcion: { term: 'Recepción', text: 'Es registrar lo que llegó del pedido. Si llegó solo una parte, es una recepción parcial y la orden sigue abierta.' },
  fecha_limite: { term: 'Fecha límite', text: 'Último día y hora en que los proveedores pueden enviar su cotización.' },
};

@Injectable({ providedIn: 'root' })
export class HelpStore {
  private readonly auth = inject(AuthStore);
  private readonly prefix = computed(() => `sonder.help.${this.auth.user()?.id ?? 'anon'}.`);

  seen(topic: string): boolean {
    return localStorage.getItem(this.prefix() + topic) === '1';
  }

  markSeen(topic: string): void {
    localStorage.setItem(this.prefix() + topic, '1');
  }

  /** CA-7: "Volver a ver las ayudas". */
  reset(): void {
    const p = this.prefix();
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((k): k is string => !!k?.startsWith(p));
    keys.forEach((k) => localStorage.removeItem(k));
  }
}

/**
 * Botón "¿Cómo funciona?" + panel con pasos (CA-1, CA-6).
 * No se abre solo: el botón lleva un punto hasta que la ayuda se ve por primera vez (CA-2).
 * Cierra con Esc, clic fuera o "Entendido".
 */
@Component({
  selector: 'sd-help',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideCircleHelp, LucideX, LucideArrowRight],
  host: { class: 'inline-flex' },
  template: `
    @if (content(); as h) {
      <button type="button" (click)="show()"
        class="relative inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:border-primary-200 hover:bg-primary-50 hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-primary-600">
        <svg lucideCircleHelp size="16" aria-hidden="true"></svg> ¿Cómo funciona?
        @if (isNew()) {
          <span class="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-white bg-primary-600" aria-hidden="true"></span>
          <span class="sr-only">(nuevo)</span>
        }
      </button>

      <dialog #panel (close)="closed()" (click)="backdrop($event)" [attr.aria-labelledby]="'help-title-' + topic()"
        class="help-sheet m-auto w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-2xl bg-white p-0 shadow-2xl ring-1 ring-slate-900/5 backdrop:bg-navy-950/40 backdrop:backdrop-blur-[2px] sm:mr-6 sm:mt-6 sm:mb-auto">
        <header class="relative bg-gradient-to-br from-primary-50 to-white px-6 pb-5 pt-6">
          <button type="button" (click)="close()" aria-label="Cerrar ayuda"
            class="absolute right-4 top-4 grid size-8 place-items-center rounded-full text-slate-500 hover:bg-white hover:text-slate-800">
            <svg lucideX size="18" aria-hidden="true"></svg>
          </button>
          <span class="grid size-10 place-items-center rounded-xl bg-white text-primary-600 shadow-sm ring-1 ring-primary-100" aria-hidden="true">
            <svg lucideCircleHelp size="20"></svg>
          </span>
          <h2 [id]="'help-title-' + topic()" class="mt-4 text-xl font-semibold tracking-tight text-navy-900">{{ h.title }}</h2>
          <p class="mt-1 text-sm text-slate-500">{{ h.steps.length }} pasos para entender esta pantalla.</p>
        </header>

        <ol class="relative max-h-[50dvh] overflow-y-auto px-6 py-5">
          @for (s of h.steps; track $index; let last = $last) {
            <li class="relative flex gap-4 pb-5 last:pb-0">
              @if (!last) { <span class="absolute left-[13px] top-8 h-[calc(100%-1.75rem)] w-px bg-slate-200" aria-hidden="true"></span> }
              <span class="relative grid size-7 shrink-0 place-items-center rounded-full bg-primary-600 text-xs font-semibold text-white" aria-hidden="true">{{ $index + 1 }}</span>
              <p class="pt-0.5 text-[15px] leading-6 text-slate-700"><span class="sr-only">Paso {{ $index + 1 }}: </span>{{ s }}</p>
            </li>
          }
        </ol>

        <footer class="px-6 pb-6">
          <div class="flex gap-3 rounded-xl bg-amber-50 p-4 ring-1 ring-amber-200/70">
            <svg lucideArrowRight size="18" class="mt-0.5 shrink-0 text-amber-700" aria-hidden="true"></svg>
            <div>
              <p class="text-sm font-semibold text-amber-900">Qué hacer ahora</p>
              <p class="mt-0.5 text-sm text-amber-900/80">{{ h.next }}</p>
            </div>
          </div>
          <button type="button" (click)="close()"
            class="mt-4 inline-flex h-11 w-full items-center justify-center rounded-xl bg-navy-900 text-sm font-semibold text-white hover:bg-navy-800">
            Entendido
          </button>
        </footer>
      </dialog>
    }
  `,
})
export class SdHelp {
  readonly topic = input.required<string>();
  private readonly all = inject(HELP_CONTENT, { optional: true }) ?? {};
  private readonly store = inject(HelpStore);
  private readonly panel = viewChild<ElementRef<HTMLDialogElement>>('panel');
  protected readonly content = computed(() => this.all[this.topic()] ?? null);
  private readonly seenNow = signal(false);
  protected readonly isNew = computed(() => !this.seenNow() && !this.store.seen(this.topic()));

  show() { this.panel()?.nativeElement.showModal(); }
  close() { this.panel()?.nativeElement.close(); }

  /** Clic en el fondo (fuera de la tarjeta) cierra. */
  protected backdrop(e: MouseEvent) {
    const el = this.panel()?.nativeElement;
    if (!el || e.target !== el) return;
    const r = el.getBoundingClientRect();
    const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) this.close();
  }

  protected closed() {
    this.store.markSeen(this.topic());
    this.seenNow.set(true);
  }
}

let tipId = 0;

/** "?" junto a un término de compras (CA-3, CA-6). Se muestra al pasar el mouse, enfocar o tocar. */
@Component({
  selector: 'sd-term',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideCircleHelp],
  host: { class: 'relative inline-flex align-middle', '(mouseenter)': 'open.set(true)', '(mouseleave)': 'open.set(false)' },
  template: `
    @if (entry(); as e) {
      <button type="button" (click)="open.set(!open())" (focus)="open.set(true)" (blur)="open.set(false)" (keydown.escape)="open.set(false)"
        [attr.aria-label]="'¿Qué es ' + e.term.toLowerCase() + '?'" [attr.aria-describedby]="id"
        class="grid size-4 place-items-center rounded-full text-slate-400 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-primary-600">
        <svg lucideCircleHelp size="14" aria-hidden="true"></svg>
      </button>
      <span [id]="id" role="tooltip" [class.hidden]="!open()"
        class="absolute left-1/2 top-full z-30 mt-2 w-72 -translate-x-1/2 rounded-lg border border-slate-200 bg-white p-3 text-left text-xs font-normal normal-case leading-5 tracking-normal text-slate-700 shadow-md">
        <span class="block font-semibold text-navy-900">{{ e.term }}</span>{{ e.text }}
      </span>
    }
  `,
})
export class SdTerm {
  readonly term = input.required<keyof typeof GLOSSARY | string>();
  protected readonly entry = computed(() => GLOSSARY[this.term()] ?? null);
  protected readonly open = signal(false);
  protected readonly id = `sd-term-${++tipId}`;
}
