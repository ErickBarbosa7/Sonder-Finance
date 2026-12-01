import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'sd-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col items-center justify-center px-6 py-14 text-center' },
  template: `
    <div class="mb-4 grid size-12 place-items-center rounded-full bg-primary-50 text-primary-600" aria-hidden="true">
      <ng-content select="[emptyIcon]" />
    </div>
    <h3 class="text-base font-semibold text-slate-900">{{ title() }}</h3>
    @if (description()) { <p class="mt-1 max-w-sm text-sm text-slate-500">{{ description() }}</p> }
    <div class="mt-5"><ng-content /></div>
  `,
})
export class SdEmptyState {
  readonly title = input.required<string>();
  readonly description = input<string>();
}

@Component({
  selector: 'sd-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block animate-pulse rounded-md bg-slate-200', 'aria-hidden': 'true' },
  template: '',
})
export class SdSkeleton {}
