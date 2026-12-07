import { Routes } from '@angular/router';
import { SdChangePasswordPage, SdNotificationsPage, authGuard, landingRedirect, passwordChangeGuard } from 'ui';

export const routes: Routes = [
  { path: 'entrar', title: 'Entrando · Sonder', loadComponent: () => import('./core/auth-pages').then((m) => m.HandoffPage) },
  // Spec 029: el acceso y el registro viven en el modal de la landing; estas rutas solo redirigen.
  { path: 'login', canActivate: [landingRedirect('suppliers', 'entrar')], children: [] },
  { path: 'registro', canActivate: [landingRedirect('suppliers', 'crear')], children: [] },
  { path: 'recuperar', canActivate: [landingRedirect('suppliers', 'recuperar')], children: [] },
  { path: 'restablecer', canActivate: [landingRedirect('suppliers', 'restablecer')], children: [] },
  { path: 'cambiar-contrasena', title: 'Crea tu contraseña · Sonder', canActivate: [authGuard, passwordChangeGuard], component: SdChangePasswordPage },
  {
    path: '',
    canActivate: [authGuard, passwordChangeGuard],
    loadComponent: () => import('./core/app-layout').then((m) => m.AppLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      { path: 'configuracion', title: 'Configuración · Sonder', loadComponent: () => import('./features/settings/configuration-page').then((m) => m.ConfigurationPage) },
      { path: 'notificaciones', title: 'Notificaciones · Sonder', component: SdNotificationsPage },
      { path: 'inicio', title: 'Inicio · Sonder', loadComponent: () => import('./features/home/home').then((m) => m.Home) },
      { path: 'rfqs', title: 'Solicitudes de cotización · Sonder', loadComponent: () => import('./features/rfqs/rfqs-page').then((m) => m.RfqsPage) },
      { path: 'rfqs/:id', title: 'Cotizar · Sonder', loadComponent: () => import('./features/rfqs/rfq-page').then((m) => m.RfqPage) },
      { path: 'ordenes', title: 'Órdenes de compra · Sonder', loadComponent: () => import('./features/orders/orders-page').then((m) => m.OrdersPage) },
      { path: 'ordenes/:id', title: 'Orden de compra · Sonder', loadComponent: () => import('./features/orders/order-page').then((m) => m.OrderPage) },
      { path: 'equipo', title: 'Equipo · Sonder', loadComponent: () => import('./features/team/team-page').then((m) => m.TeamPage) },
      { path: 'clientes', title: 'Clientes · Sonder', loadComponent: () => import('./features/portal/clients-page').then((m) => m.ClientsPage) },
      { path: 'clientes/:id', title: 'Cliente · Sonder', loadComponent: () => import('./features/portal/client-page').then((m) => m.ClientPage) },
      // Los avisos y correos anteriores apuntan a /invitaciones.
      { path: 'invitaciones', pathMatch: 'full', redirectTo: () => '/clientes?vista=invitaciones' },
      { path: 'perfil', title: 'Perfil · Sonder', loadComponent: () => import('./features/portal/profile-page').then((m) => m.ProfilePage) },
    ],
  },
  { path: '**', redirectTo: '' },
];
