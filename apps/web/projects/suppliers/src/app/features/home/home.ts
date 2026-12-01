import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { HealthApi, SdButton, SdCard, SdPageHeader, SdSkeleton, SdStatusBadge, ToastService } from 'ui';

/** Pantalla temporal (spec 000): verifica conexión con la API y muestra el sistema de diseño. */
@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdPageHeader, SdCard, SdButton, SdStatusBadge, SdSkeleton],
  template: `
    <sd-page-header title="Inicio" description="Estado del sistema y componentes base.">
      <button sdButton variant="secondary" (click)="health.reload()">Reintentar</button>
    </sd-page-header>

    <div class="grid gap-6 md:grid-cols-2">
      <sd-card title="Conexión con la API">
        @if (health.isLoading()) {
          <sd-skeleton class="h-6 w-40" />
        } @else if (health.error()) {
          <p class="text-sm text-danger-600" role="alert">No pudimos conectar con la API. Verifica que esté corriendo en el puerto 8000.</p>
        } @else {
          <p class="flex items-center gap-2 text-sm text-slate-700">
            <span class="size-2 rounded-full bg-success-600" aria-hidden="true"></span>
            API en línea · estado: <strong>{{ health.value()?.status }}</strong>
          </p>
        }
      </sd-card>

      <sd-card title="Componentes">
        <div class="flex flex-wrap gap-2">
          @for (s of statuses; track s) { <sd-status-badge [status]="s" /> }
        </div>
        <div class="mt-5 flex flex-wrap gap-3">
          <button sdButton (click)="toast.success('Cotización enviada correctamente.')">Primario</button>
          <button sdButton variant="secondary">Secundario</button>
          <button sdButton variant="danger" (click)="toast.error('No se pudo rechazar la solicitud.')">Peligro</button>
          <button sdButton [loading]="true">Guardando</button>
        </div>
      </sd-card>
    </div>
  `,
})
export class Home {
  private readonly api = inject(HealthApi);
  protected readonly toast = inject(ToastService);
  protected readonly health = rxResource({ stream: () => this.api.check() });
  protected readonly statuses = ['pending', 'in_sourcing', 'submitted', 'selected', 'rejected', 'completed'];
}
