import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SdButton, SdField, SdInput, SdModal, SdCharCount } from 'ui';
import { DecisionController } from './decision';
import { PurchaseRequest } from './requests.api';

@Component({
  selector: 'app-reject-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdCharCount, FormsModule, SdModal, SdButton, SdField, SdInput],
  template: `
    <sd-modal [title]="'Rechazar ' + (d.rejecting()?.folio ?? '')" description="El solicitante verá el motivo en su app."
      [open]="!!d.rejecting()" (openChange)="!$event && d.rejecting.set(null)">
      <sd-field label="Motivo del rechazo" for="reason" [required]="true" [error]="d.reasonError()">
        <textarea sdInput id="reason" rows="3" maxlength="1000" [ngModel]="d.reason()" (ngModelChange)="d.reason.set($event)"
          placeholder="Ej. Hay existencias en almacén; solicita solo la diferencia."></textarea>
        <sd-char-count [value]="d.reason()" [max]="1000" />
      </sd-field>
      <ng-container modalActions>
        <button sdButton variant="secondary" type="button" (click)="d.rejecting.set(null)">Cancelar</button>
        <button sdButton variant="danger" type="button" [loading]="d.busyId() !== null" (click)="submit()">Rechazar solicitud</button>
      </ng-container>
    </sd-modal>
  `,
})
export class RejectModal {
  protected readonly d = inject(DecisionController);
  readonly rejected = output<PurchaseRequest>();

  protected async submit() {
    const r = await this.d.confirmReject();
    if (r) this.rejected.emit(r);
  }
}
