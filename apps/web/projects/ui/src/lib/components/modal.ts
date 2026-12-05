import { ChangeDetectionStrategy, Component, ElementRef, effect, input, model, viewChild } from '@angular/core';

/** Modal accesible sobre <dialog> nativo (foco atrapado y Esc incluidos). */
@Component({
  selector: 'sd-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialog (close)="open.set(false)" [attr.aria-labelledby]="'modal-title'"
      [class.max-w-lg]="size() === 'md'" [class.max-w-2xl]="size() === 'lg'"
      class="m-auto w-[calc(100%-2rem)] rounded-[var(--radius-card)] bg-white p-0 shadow-xl backdrop:bg-navy-950/50">
      <header class="border-b border-slate-200 px-6 py-4">
        <h2 id="modal-title" class="text-lg font-semibold text-slate-900">{{ title() }}</h2>
        @if (description()) { <p class="mt-1 text-sm text-slate-500">{{ description() }}</p> }
      </header>
      <div class="max-h-[70dvh] overflow-y-auto px-6 py-5"><ng-content /></div>
      <footer class="flex justify-end gap-3 bg-slate-50 px-6 py-4"><ng-content select="[modalActions]" /></footer>
    </dialog>
  `,
})
export class SdModal {
  readonly title = input.required<string>();
  readonly description = input<string>();
  /** `lg` para formularios a dos columnas (spec 043). */
  readonly size = input<'md' | 'lg'>('md');
  readonly open = model(false);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const el = this.dialog().nativeElement;
      if (this.open() && !el.open) el.showModal();
      if (!this.open() && el.open) el.close();
    });
  }
}
