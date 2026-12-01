import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavGroup, SdShell, SdToaster } from 'ui';
import { LucideLayoutDashboard, LucideInbox, LucideFileText, LucidePackage, LucideBuilding2 } from '@lucide/angular';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, SdShell, SdToaster],
  template: `
    <sd-shell product="Suppliers" [nav]="nav">
      <router-outlet />
    </sd-shell>
    <sd-toaster />
  `,
})
export class App {
  protected readonly nav: NavGroup[] = [
    { title: 'Principal', items: [
      { label: 'Inicio', path: '/inicio', icon: LucideLayoutDashboard },
      { label: 'Solicitudes de cotización', path: '/rfqs', icon: LucideInbox },
      { label: 'Mis cotizaciones', path: '/cotizaciones', icon: LucideFileText },
      { label: 'Órdenes', path: '/ordenes', icon: LucidePackage },
    ] },
    { title: 'Cuenta', items: [
      { label: 'Perfil de empresa', path: '/perfil', icon: LucideBuilding2 },
    ] },
  ];
}
