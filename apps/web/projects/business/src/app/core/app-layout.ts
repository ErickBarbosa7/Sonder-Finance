import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthStore, NavGroup, SdShell, SdUserMenu } from 'ui';
import { canAccess } from './access';
import { LucideLayoutDashboard, LucideClipboardList, LucideCircleCheck, LucideScale, LucidePackage, LucideTruck, LucideBuilding2, LucideUsers, LucideNetwork, LucideSettings, LucideLandmark } from '@lucide/angular';

@Component({
  selector: 'app-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, SdShell, SdUserMenu],
  template: `
    <sd-shell product="Business" [nav]="nav()" notificationsEndpoint="/notifications">
      <sd-user-menu shellUser />
      <router-outlet />
    </sd-shell>
  `,
})
export class AppLayout {
  private readonly auth = inject(AuthStore);

  private readonly allNav: NavGroup[] = [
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

  /** Spec 037 · CA-1 a CA-4: solo las secciones del rol; grupos vacíos fuera. */
  protected readonly nav = computed(() => {
    const roles = this.auth.roles();
    return this.allNav
      .map((g) => ({ ...g, items: g.items.filter((i) => canAccess(roles, i.path)) }))
      .filter((g) => g.items.length > 0);
  });
}
