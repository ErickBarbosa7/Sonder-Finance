import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Spec 020 · Panel editorial compartido por login y registro.
 * Siempre oscuro (Alpine Sage dark). Sin border-l acento, sin dots pulsantes.
 */
@Component({
  selector: 'app-auth-aside',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:px-14 lg:py-12',
    style: 'background: #0c100e;',
  },
  template: `
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0"
      style="background-image: linear-gradient(to right, rgba(239,243,241,.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(239,243,241,.05) 1px, transparent 1px); background-size: 48px 48px;"
    ></div>

    <div class="relative">
      <span style="color: #b8c4be; font-size: 11px; font-weight: 500; letter-spacing: 0.18em; text-transform: uppercase;">
        {{ appLabel() }}
      </span>
    </div>

    <div class="relative" style="max-width: 24rem;">
      <p style="color: #eff3f1; font-size: clamp(3rem, 5.5vw, 4.25rem); font-weight: 700; letter-spacing: -0.04em; line-height: 0.99; text-wrap: balance;">
        Sonder
      </p>
      <p style="margin-top: 1.25rem; color: #c2ccca; font-size: 1.0625rem; line-height: 1.55; max-width: 36ch;">
        {{ subtitle() }}
      </p>

      @if (steps().length) {
        <ol style="margin-top: 2.5rem; border-top: 1px solid rgba(239,243,241,.1);" aria-label="Pasos para empezar">
          @for (s of steps(); track s; let i = $index) {
            <li style="border-bottom: 1px solid rgba(239,243,241,.07); padding: 0.75rem 0; display: flex; align-items: baseline; gap: 1rem;">
              <span style="font-size: 0.6875rem; font-weight: 600; color: #7aaa7e; font-variant-numeric: tabular-nums; min-width: 1.5rem;">0{{ i + 1 }}</span>
              <span style="font-size: 0.875rem; color: #b8c4be;">{{ s }}</span>
            </li>
          }
        </ol>
      }
    </div>

    <p class="relative" style="font-size: 0.75rem; color: #7a8882;">Gratis para proveedores.</p>
  `,
})
export class AuthAside {
  readonly appLabel = input('Acceso único');
  readonly subtitle = input.required<string>();
  readonly steps = input<string[]>([]);
}
