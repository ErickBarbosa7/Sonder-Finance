import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Barra de progreso por pasos de los formularios de crear cuenta (spec 029). */
@Component({
  selector: 'app-step-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol class="mb-5 grid gap-3" [style.grid-template-columns]="'repeat(' + steps().length + ', 1fr)'" aria-label="Pasos">
      @for (s of steps(); track s; let i = $index) {
        <li [attr.aria-current]="current() === i ? 'step' : null">
          <div class="h-1 rounded-full transition-colors" [style.background]="current() >= i ? 'var(--as-accent)' : 'var(--as-surface-elevated)'"></div>
          <p class="mt-1.5 text-xs font-medium" [style.color]="current() >= i ? 'var(--as-accent)' : 'var(--as-text-secondary)'">Paso {{ i + 1 }} · {{ s }}</p>
        </li>
      }
    </ol>
  `,
})
export class StepBar {
  readonly steps = input.required<string[]>();
  readonly current = input.required<number>();
}
