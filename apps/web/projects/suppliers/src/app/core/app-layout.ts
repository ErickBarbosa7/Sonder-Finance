import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavGroup, SdShell, SdUserMenu } from 'ui';
import { LucideLayoutDashboard, LucideInbox, LucideFileText, LucidePackage, LucideBuilding2, LucideHandshake } from '@lucide/angular';

@Component({
  selector: 'app-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, SdShell, SdUserMenu],
  template: `
    <sd-shell product="Suppliers" [nav]="nav">
      <sd-user-menu shellUser />
      <router-outlet />
    </sd-shell>
  `,
})
export class AppLayout {
  protected readonly nav: NavGroup[] = [
    { title: 'Principal', items: [
      { label: 'Inicio', path: '/inicio', icon: LucideLayoutDashboard },
      { label: 'Solicitudes de cotización', path: '/rfqs', icon: LucideInbox },
      { label: 'Mis cotizaciones', path: '/cotizaciones', icon: LucideFileText },
      { label: 'Órdenes', path: '/ordenes', icon: LucidePackage },
      { label: 'Empresas', path: '/invitaciones', icon: LucideHandshake },
    ] },
    { title: 'Cuenta', items: [
      { label: 'Perfil de empresa', path: '/perfil', icon: LucideBuilding2 },
    ] },
  ];
}
