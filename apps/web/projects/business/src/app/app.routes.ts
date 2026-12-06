import { Routes } from '@angular/router';
import { authGuard, landingRedirect, passwordChangeGuard } from 'ui';
import { roleGuard } from './core/access';
import { SdNotificationsPage } from 'ui';

export const routes: Routes = [
  { path: 'entrar', title: 'Entrando · Sonder', loadComponent: () => import('./core/auth-pages').then((m) => m.HandoffPage) },
  // Spec 029: el acceso vive en el modal de la landing; estas rutas solo redirigen (los correos viejos siguen sirviendo).
  { path: 'login', canActivate: [landingRedirect('business', 'entrar')], children: [] },
  { path: 'recuperar', canActivate: [landingRedirect('business', 'recuperar')], children: [] },
  { path: 'restablecer', canActivate: [landingRedirect('business', 'restablecer')], children: [] },
  // Spec 047 · CA-3: pantalla fuera del layout para quien entró con contraseña temporal.
  { path: 'cambiar-contrasena', title: 'Crea tu contraseña · Sonder', canActivate: [authGuard, passwordChangeGuard], loadComponent: () => import('./core/change-password-page').then((m) => m.ChangePasswordPage) },
  {
    path: '',
    canActivate: [authGuard, passwordChangeGuard],
    loadComponent: () => import('./core/app-layout').then((m) => m.AppLayout),
    // Spec 037 · CA-5: cada ruta hija revisa el rol (las libres pasan siempre).
    canActivateChild: [roleGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      { path: 'configuracion', title: 'Configuración · Sonder', loadComponent: () => import('./features/settings/configuration-page').then((m) => m.ConfigurationPage) },
      { path: 'notificaciones', title: 'Notificaciones · Sonder', component: SdNotificationsPage },
      { path: 'inicio', title: 'Inicio · Sonder', loadComponent: () => import('./features/home/home').then((m) => m.Home) },
      { path: 'solicitudes', title: 'Solicitudes · Sonder', loadComponent: () => import('./features/requests/requests-page').then((m) => m.RequestsPage) },
      { path: 'solicitudes/nueva', title: 'Nueva solicitud · Sonder', loadComponent: () => import('./features/requests/new-request-page').then((m) => m.NewRequestPage) },
      { path: 'solicitudes/:id', title: 'Solicitud · Sonder', loadComponent: () => import('./features/requests/request-detail-page').then((m) => m.RequestDetailPage) },
      { path: 'aprobaciones', title: 'Aprobaciones · Sonder', loadComponent: () => import('./features/requests/approvals-page').then((m) => m.ApprovalsPage) },
      { path: 'cotizaciones', title: 'Cotizaciones · Sonder', loadComponent: () => import('./features/sourcing/rfqs-page').then((m) => m.RfqsPage) },
      { path: 'cotizaciones/:id', title: 'Comparador · Sonder', loadComponent: () => import('./features/sourcing/comparison-page').then((m) => m.ComparisonPage) },
      { path: 'ordenes', title: 'Órdenes de compra · Sonder', loadComponent: () => import('./features/orders/orders-page').then((m) => m.OrdersPage) },
      { path: 'ordenes/:id', title: 'Orden de compra · Sonder', loadComponent: () => import('./features/orders/order-detail-page').then((m) => m.OrderDetailPage) },
      { path: 'recepciones', title: 'Recepciones · Sonder', data: { receiving: true }, loadComponent: () => import('./features/orders/orders-page').then((m) => m.OrdersPage) },
      { path: 'proveedores', title: 'Proveedores · Sonder', loadComponent: () => import('./features/suppliers/suppliers-page').then((m) => m.SuppliersPage) },
      { path: 'empresa', title: 'Mi empresa · Sonder', loadComponent: () => import('./features/company/company-page').then((m) => m.CompanyPage) },
      { path: 'usuarios', title: 'Usuarios · Sonder', loadComponent: () => import('./features/settings/users-page').then((m) => m.UsersPage) },
      { path: 'departamentos', title: 'Departamentos · Sonder', loadComponent: () => import('./features/settings/departments-page').then((m) => m.DepartmentsPage) },
    ],
  },
  { path: '**', redirectTo: '' },
];
