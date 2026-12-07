import { ChangeDetectionStrategy, Component, effect, inject, input, model, output, signal, untracked } from '@angular/core';
import { SdButton } from './button';
import { SdField, SdInput } from './field';
import { SdModal } from './modal';
import { ToastService } from './toast';

/**
 * Specs 047 y 051: da acceso sin correo. La persona que administra elige una contraseña temporal (generada o escrita)
 * y la ve una sola vez para entregarla por su propio medio. Quien llama hace la petición y devuelve `issued`.
 */
@Component({
  selector: 'sd-temp-password-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdModal, SdButton, SdField, SdInput],
  template: `
    <sd-modal [title]="reset() ? 'Restablecer contraseña' : 'Asignar contraseña'"
      [description]="name() ? 'Para ' + name() + '. Tendrá que cambiarla al entrar.' : ''" [(open)]="open">
      @if (issued(); as pwd) {
        <div class="space-y-3" role="status">
          <p class="text-sm text-slate-700">Entrégale esta contraseña por un medio seguro. <strong>Solo se muestra ahora.</strong></p>
          <div class="flex items-center gap-2 rounded-lg bg-slate-50 px-4 py-3">
            <code class="min-w-0 flex-1 select-all break-all font-mono text-base text-navy-900">{{ pwd }}</code>
            <button sdButton variant="secondary" size="sm" type="button" (click)="copy(pwd)">Copiar</button>
          </div>
        </div>
      } @else {
        <sd-field label="Contraseña (opcional)" for="temp-pwd" [error]="error()" hint="Déjala vacía para generar una segura. Mínimo 8 caracteres, con letras y números.">
          <input sdInput id="temp-pwd" type="text" autocomplete="off" maxlength="72" [value]="typed()" (input)="typed.set($any($event.target).value)" />
        </sd-field>
      }
      <ng-container modalActions>
        @if (issued()) {
          <button sdButton type="button" (click)="open.set(false)">Listo</button>
        } @else {
          <button sdButton variant="secondary" type="button" (click)="open.set(false)">Cancelar</button>
          <button sdButton type="button" [loading]="saving()" (click)="confirm.emit(typed().trim() || null)">{{ reset() ? 'Restablecer' : 'Asignar contraseña' }}</button>
        }
      </ng-container>
    </sd-modal>
  `,
})
export class SdTempPasswordModal {
  readonly open = model(false);
  /** Persona a la que se le da acceso. */
  readonly name = input('');
  /** Cuenta que ya estaba activa: cambia el texto a "Restablecer". */
  readonly reset = input(false);
  readonly saving = input(false);
  readonly error = input<string | null>(null);
  /** Contraseña generada por la API; mientras exista se muestra en lugar del formulario. */
  readonly issued = input<string | null>(null);
  /** Contraseña escrita por quien administra, o `null` para que la API genere una. */
  readonly confirm = output<string | null>();

  private readonly toast = inject(ToastService);
  protected readonly typed = signal('');

  constructor() {
    // Cada vez que se abre, el campo empieza vacío.
    effect(() => { if (this.open()) untracked(() => this.typed.set('')); });
  }

  protected async copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      this.toast.success('Contraseña copiada.');
    } catch {
      this.toast.error('No pudimos copiarla. Selecciónala y cópiala a mano.');
    }
  }
}
