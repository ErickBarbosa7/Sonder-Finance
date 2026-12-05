import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Envuelve un control con label, ayuda y error accesibles. */
@Component({
  selector: 'sd-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label [attr.for]="for()" class="mb-1.5 block text-sm font-medium text-slate-800">
      {{ label() }} @if (required()) { <span class="text-danger-600" aria-hidden="true">*</span> } @else if (optional()) { <span class="ml-1 text-xs font-normal text-slate-400">Opcional</span> }
    </label>
    <ng-content />
    @if (error()) {
      <p [id]="for() + '-error'" class="mt-1.5 text-sm text-danger-600" role="alert">{{ error() }}</p>
    } @else if (hint()) {
      <p [id]="for() + '-hint'" class="mt-1.5 text-sm text-slate-500">{{ hint() }}</p>
    }
  `,
})
export class SdField {
  readonly label = input.required<string>();
  readonly for = input.required<string>();
  readonly hint = input<string>();
  readonly error = input<string | null>();
  readonly required = input(false);
  /** Muestra «Opcional» junto a la etiqueta (spec 043 · CA-3). */
  readonly optional = input(false);
}

/** Estilo base para input, select y textarea: <input sdInput> */
@Component({
  selector: 'input[sdInput], select[sdInput], textarea[sdInput]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'block w-full rounded-[var(--radius-control)] border-0 bg-white px-3 py-2.5 text-sm text-slate-900 ' +
      'ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 ' +
      'focus:ring-2 focus:ring-primary-600 focus:outline-none ' +
      'aria-invalid:ring-danger-600 disabled:bg-slate-100 disabled:text-slate-500',
  },
  // <ng-content />: sin esto, en <select> el componente reemplazaba las <option> y la lista salía vacía.
  template: '<ng-content />',
})
export class SdInput {}
