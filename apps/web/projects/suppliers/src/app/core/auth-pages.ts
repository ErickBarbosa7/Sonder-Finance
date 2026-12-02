import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SdHandoffPage } from 'ui';

/** Spec 018: recibe la sesión abierta en la landing (`/entrar#token=…`). */
@Component({
  selector: 'app-handoff-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdHandoffPage],
  template: `<sd-handoff-page />`,
})
export class HandoffPage {}
