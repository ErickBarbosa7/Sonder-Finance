import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavGroup, SdShell, SdUserMenu } from 'ui';
import { LucideLayoutDashboard, LucideInbox, LucidePackage, LucideBuilding2, LucideHandshake, LucideSettings } from '@lucide/angular';

export const SUPPLIER_NAV: NavGroup[] = [
  { title: 'Principal', items: [
    { label: 'Inicio', path: '/inicio', icon: LucideLayoutDashboard },
    { label: 'Cotizaciones', path: '/rfqs', icon: LucideInbox },
    { label: 'Órdenes', path: '/ordenes', icon: LucidePackage },
  ] },
  { title: 'Relación', items: [
    { label: 'Empresas', path: '/invitaciones', icon: LucideHandshake },
  ] },
  { title: 'Cuenta', items: [
    { label: 'Perfil de empresa', path: '/perfil', icon: LucideBuilding2 },
    { label: 'Configuración', path: '/configuracion', icon: LucideSettings },
  ] },
];

@Component({
  selector: 'app-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, SdShell, SdUserMenu],
  template: `
    <sd-shell product="Suppliers" [nav]="nav" notificationsEndpoint="/supplier/notifications">
      <sd-user-menu shellUser />
      <router-outlet />
    </sd-shell>
  `,
})
export class AppLayout {
  protected readonly nav = SUPPLIER_NAV;
}
