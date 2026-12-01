import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideCheck } from '@lucide/angular';

/** Panel izquierdo de login y registro (spec 018/019): marca, frase y una muestra real del producto. */
@Component({
  selector: 'app-auth-aside',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LucideCheck],
  host: { class: 'relative hidden overflow-hidden bg-navy-900 text-white lg:flex lg:flex-col lg:justify-between lg:p-14' },
  template: `
    <div class="pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full bg-primary-600/25 blur-3xl" aria-hidden="true"></div>
    <div class="pointer-events-none absolute -bottom-48 -left-32 size-[30rem] rounded-full bg-sky-400/10 blur-3xl" aria-hidden="true"></div>

    <a routerLink="/" class="relative text-2xl font-semibold tracking-tight">Sonder</a>

    <div class="relative max-w-md">
      <h2 class="text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">{{ title() }}</h2>
      <p class="mt-4 text-lg text-slate-300">{{ subtitle() }}</p>

      @if (steps().length) {
        <ol class="mt-10 space-y-4">
          @for (s of steps(); track s; let i = $index) {
            <li class="flex items-center gap-3 text-slate-200">
              <span class="grid size-7 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-semibold ring-1 ring-white/20">{{ i + 1 }}</span>{{ s }}
            </li>
          }
        </ol>
      }

      <!-- Muestra del comparador -->
      <div aria-hidden="true" class="mt-10 rotate-[-1.5deg] rounded-2xl bg-white p-4 text-[#0f172a] shadow-2xl shadow-black/30 ring-1 ring-black/5">
        <p class="text-[11px] text-[#64748b]">Sillas para sala de juntas · 3 cotizaciones</p>
        <p class="mt-0.5 text-sm font-semibold text-[#0b1b3a]">Muebles Lux es la más barata: $18,400.00</p>
        @for (b of bars; track b.n) {
          <div class="mt-2.5">
            <div class="flex justify-between text-[11px]"><span class="text-[#334155]">{{ b.n }}</span><span class="font-semibold" [style.color]="b.best ? '#15803d' : '#0f172a'">{{ b.t }}</span></div>
            <div class="mt-1 h-2 rounded-sm bg-[#f1f5f9]"><div class="h-full rounded-sm" [style.width.%]="b.p" [style.background]="b.best ? '#16a34a' : '#94a3b8'"></div></div>
          </div>
        }
        <div class="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-[#15803d]"><svg lucideCheck size="13"></svg> Tú eliges; Sonder te muestra las diferencias.</div>
      </div>
    </div>

    <p class="relative text-sm text-slate-400">Gratis para proveedores.</p>
  `,
})
export class AuthAside {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly steps = input<string[]>([]);
  protected readonly bars = [
    { n: 'Muebles Lux', t: '$18,400.00', p: 86, best: true },
    { n: 'Oficenter', t: '$19,650.00', p: 92, best: false },
    { n: 'Sillas MX', t: '$21,300.00', p: 100, best: false },
  ];
}
