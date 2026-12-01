import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { LucideMonitor, LucideMoon, LucideRotateCcw, LucideSun } from '@lucide/angular';
import { AuthStore } from '../auth/auth.store';
import { ROLE_LABELS } from '../auth/auth.models';
import { SdPageHeader } from '../layout/page-header';
import { HelpStore } from '../help/help';
import { ToastService } from '../components/toast';
import { PreferencesStore, TextSize, ThemePref } from './preferences';

/** Spec 017 · Configuración y accesibilidad (Business y Suppliers). */
@Component({
  selector: 'sd-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdPageHeader, LucideSun, LucideMoon, LucideMonitor, LucideRotateCcw],
  template: `
    <sd-page-header title="Configuración" description="Ajusta cómo se ve Sonder en este dispositivo." />

    <div class="grid max-w-5xl gap-6 lg:grid-cols-[1fr_20rem]">
      <div class="space-y-6">
        <!-- Tema (CA-2) -->
        <section aria-labelledby="theme-title" class="rounded-[var(--radius-card)] border border-slate-200 bg-white p-5">
          <h2 id="theme-title" class="text-base font-semibold text-navy-900">Tema</h2>
          <p class="mt-0.5 text-sm text-slate-500">El modo oscuro cansa menos la vista con poca luz.</p>
          <div role="radiogroup" aria-labelledby="theme-title" class="mt-4 grid gap-3 sm:grid-cols-3">
            @for (t of themes; track t.value) {
              <label class="flex cursor-pointer flex-col gap-3 rounded-xl border border-slate-200 p-3 hover:border-slate-300 has-checked:border-primary-600 has-checked:ring-1 has-checked:ring-primary-600">
                <span class="h-16 overflow-hidden rounded-lg border border-slate-200" [class]="t.preview" aria-hidden="true">
                  <span class="mx-2 mt-2 block h-2 w-10 rounded-full" [class]="t.bar"></span>
                  <span class="mx-2 mt-1.5 block h-2 w-16 rounded-full" [class]="t.bar2"></span>
                </span>
                <span class="flex items-center gap-2 text-sm font-medium text-slate-800">
                  <input type="radio" name="theme" [checked]="prefs().theme === t.value" (change)="setTheme(t.value)" />
                  @switch (t.value) {
                    @case ('light') { <svg lucideSun size="16" aria-hidden="true"></svg> }
                    @case ('dark') { <svg lucideMoon size="16" aria-hidden="true"></svg> }
                    @default { <svg lucideMonitor size="16" aria-hidden="true"></svg> }
                  }
                  {{ t.label }}
                </span>
              </label>
            }
          </div>
        </section>

        <!-- Tamaño de letra (CA-3) -->
        <section aria-labelledby="size-title" class="rounded-[var(--radius-card)] border border-slate-200 bg-white p-5">
          <h2 id="size-title" class="text-base font-semibold text-navy-900">Tamaño de letra</h2>
          <p class="mt-0.5 text-sm text-slate-500">Agranda todo el texto y los botones de Sonder.</p>
          <div role="radiogroup" aria-labelledby="size-title" class="mt-4 grid grid-cols-3 gap-3">
            @for (z of sizes; track z.value) {
              <label class="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-slate-200 px-3 py-4 hover:border-slate-300 has-checked:border-primary-600 has-checked:bg-primary-50/60 has-checked:ring-1 has-checked:ring-primary-600">
                <span class="font-semibold text-navy-900" [style.font-size.px]="z.px" aria-hidden="true">Aa</span>
                <span class="flex items-center gap-2 text-sm text-slate-700">
                  <input type="radio" name="size" [checked]="prefs().textSize === z.value" (change)="store.set('textSize', z.value)" /> {{ z.label }}
                </span>
              </label>
            }
          </div>
        </section>

        <!-- Movimiento (CA-4) -->
        <section class="rounded-[var(--radius-card)] border border-slate-200 bg-white p-5">
          <label class="flex cursor-pointer items-start justify-between gap-4">
            <span>
              <span class="block text-base font-semibold text-navy-900">Reducir animaciones</span>
              <span class="mt-0.5 block text-sm text-slate-500">Quita movimientos y transiciones. Útil si te marean o distraen.</span>
            </span>
            <span class="relative mt-1 inline-flex shrink-0">
              <input type="checkbox" role="switch" class="peer sr-only" [checked]="prefs().reduceMotion" (change)="store.set('reduceMotion', !prefs().reduceMotion)" />
              <span class="h-6 w-11 rounded-full bg-slate-300 transition-colors peer-checked:bg-primary-600 peer-focus-visible:ring-2 peer-focus-visible:ring-primary-600 peer-focus-visible:ring-offset-2" aria-hidden="true"></span>
              <span class="absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" aria-hidden="true"></span>
            </span>
          </label>
        </section>

        <div class="flex flex-wrap gap-3">
          <button type="button" (click)="resetHelp()" class="inline-flex h-10 items-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Volver a ver las ayudas
          </button>
          <button type="button" (click)="reset()" class="inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-medium text-slate-600 hover:bg-slate-100">
            <svg lucideRotateCcw size="15" aria-hidden="true"></svg> Restablecer valores
          </button>
        </div>
      </div>

      <aside class="space-y-6">
        <!-- Vista previa (CA-6) -->
        <section aria-label="Vista previa" class="rounded-[var(--radius-card)] border border-slate-200 bg-white p-5">
          <p class="text-xs font-medium text-slate-500">Vista previa</p>
          <p class="mt-2 text-lg font-semibold text-navy-900">Toallas para temporada alta</p>
          <p class="mt-1 text-sm text-slate-600">Blancos del Centro es la más barata: <span class="tabular font-semibold text-success-700">$27,000.00</span></p>
          <div class="mt-3 h-3 rounded-sm bg-slate-100"><div class="h-full w-3/4 rounded-sm bg-success-600"></div></div>
          <button type="button" class="mt-4 inline-flex h-9 items-center rounded-lg bg-primary-600 px-3 text-sm font-semibold text-white">Elegir</button>
        </section>

        <!-- Cuenta (CA-7) -->
        <section aria-labelledby="account-title" class="rounded-[var(--radius-card)] border border-slate-200 bg-white p-5">
          <h2 id="account-title" class="text-base font-semibold text-navy-900">Tu cuenta</h2>
          <dl class="mt-3 space-y-2 text-sm">
            <div><dt class="text-slate-500">Nombre</dt><dd class="font-medium text-slate-800">{{ auth.user()?.name }}</dd></div>
            <div><dt class="text-slate-500">Correo</dt><dd class="font-medium text-slate-800">{{ auth.user()?.email }}</dd></div>
            <div><dt class="text-slate-500">{{ auth.user()?.supplier ? 'Proveedor' : 'Empresa' }}</dt><dd class="font-medium text-slate-800">{{ auth.user()?.supplier?.name ?? auth.company()?.name }}</dd></div>
            @if (roles()) { <div><dt class="text-slate-500">Rol</dt><dd class="font-medium text-slate-800">{{ roles() }}</dd></div> }
          </dl>
        </section>
      </aside>
    </div>
  `,
})
export class SdSettingsPage {
  protected readonly store = inject(PreferencesStore);
  protected readonly auth = inject(AuthStore);
  private readonly help = inject(HelpStore);
  private readonly toast = inject(ToastService);
  protected readonly prefs = this.store.prefs;
  protected readonly roles = computed(() => (this.auth.company()?.roles ?? []).map((r) => ROLE_LABELS[r] ?? r).join(', '));

  protected readonly themes: { value: ThemePref; label: string; preview: string; bar: string; bar2: string }[] = [
    { value: 'light', label: 'Claro', preview: '!bg-[#f8fafc]', bar: '!bg-[#2563eb]', bar2: '!bg-[#cbd5e1]' },
    { value: 'dark', label: 'Oscuro', preview: '!bg-[#0b1120]', bar: '!bg-[#3b82f6]', bar2: '!bg-[#334155]' },
    { value: 'system', label: 'Igual que mi sistema', preview: '!bg-[linear-gradient(90deg,#f8fafc_50%,#0b1120_50%)]', bar: '!bg-[#2563eb]', bar2: '!bg-[#64748b]' },
  ];
  protected readonly sizes: { value: TextSize; label: string; px: number }[] = [
    { value: 'normal', label: 'Normal', px: 16 }, { value: 'large', label: 'Grande', px: 20 }, { value: 'xlarge', label: 'Muy grande', px: 24 },
  ];

  protected setTheme(t: ThemePref) { this.store.set('theme', t); }
  protected reset() { this.store.reset(); this.toast.success('Restablecimos la configuración.'); }
  protected resetHelp() { this.help.reset(); this.toast.success('Las ayudas volverán a marcarse como nuevas.'); }
}
