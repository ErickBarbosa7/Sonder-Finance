import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'sd-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'mb-8 flex flex-wrap items-end justify-between gap-4' },
  template: `
    <div>
      <h1 class="text-2xl font-semibold tracking-tight text-slate-900">{{ title() }}</h1>
      @if (description()) { <p class="mt-1 text-sm text-slate-500">{{ description() }}</p> }
    </div>
    <div class="flex gap-3"><ng-content /></div>
  `,
})
export class SdPageHeader {
  readonly title = input.required<string>();
  readonly description = input<string>();
}
