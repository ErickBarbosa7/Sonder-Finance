import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavGroup, SdShell, SdToaster } from 'ui';
import { LucideLayoutDashboard, LucideClipboardList, LucideCircleCheck, LucideScale, LucidePackage, LucideTruck, LucideBuilding2, LucideUsers, LucideSettings } from '@lucide/angular';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, SdShell, SdToaster],
  template: `
    <sd-shell product="Business" [nav]="nav">
      <router-outlet />
    </sd-shell>
    <sd-toaster />
  `,
})
export class App {
  protected readonly nav: NavGroup[] = [
    { title: 'Principal', items: [
      { label: 'Inicio', path: '/inicio', icon: LucideLayoutDashboard },
      { label: 'Solicitudes', path: '/solicitudes', icon: LucideClipboardList },
      { label: 'Aprobaciones', path: '/aprobaciones', icon: LucideCircleCheck },
    ] },
    { title: 'Abastecimiento', items: [
      { label: 'Cotizaciones', path: '/cotizaciones', icon: LucideScale },
      { label: 'Órdenes de compra', path: '/ordenes', icon: LucidePackage },
      { label: 'Recepciones', path: '/recepciones', icon: LucideTruck },
      { label: 'Proveedores', path: '/proveedores', icon: LucideBuilding2 },
    ] },
    { title: 'Administración', items: [
      { label: 'Usuarios', path: '/usuarios', icon: LucideUsers },
      { label: 'Configuración', path: '/configuracion', icon: LucideSettings },
    ] },
  ];
}
