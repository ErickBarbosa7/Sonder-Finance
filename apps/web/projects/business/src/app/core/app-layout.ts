import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavGroup, SdShell, SdUserMenu } from 'ui';
import { LucideLayoutDashboard, LucideClipboardList, LucideCircleCheck, LucideScale, LucidePackage, LucideTruck, LucideBuilding2, LucideUsers, LucideNetwork, LucideSettings, LucideLandmark } from '@lucide/angular';

@Component({
  selector: 'app-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, SdShell, SdUserMenu],
  template: `
    <sd-shell product="Business" [nav]="nav" notificationsEndpoint="/notifications">
      <sd-user-menu shellUser />
      <router-outlet />
    </sd-shell>
  `,
})
export class AppLayout {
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
      { label: 'Mi empresa', path: '/empresa', icon: LucideLandmark },
      { label: 'Usuarios', path: '/usuarios', icon: LucideUsers },
      { label: 'Departamentos', path: '/departamentos', icon: LucideNetwork },
      { label: 'Configuración', path: '/configuracion', icon: LucideSettings },
    ] },
  ];
}
