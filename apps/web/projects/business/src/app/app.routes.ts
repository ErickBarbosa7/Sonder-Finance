import { Routes } from '@angular/router';
import { authGuard, guestGuard } from 'ui';

const PRODUCT = { product: 'Business' };

export const routes: Routes = [
  { path: 'entrar', title: 'Entrando · Sonder', loadComponent: () => import('./core/auth-pages').then((m) => m.HandoffPage) },
  { path: 'login', title: 'Iniciar sesión · Sonder', canActivate: [guestGuard], data: PRODUCT,
    loadComponent: () => import('./core/auth-pages').then((m) => m.LoginPage) },
  { path: 'recuperar', title: 'Recuperar acceso · Sonder', canActivate: [guestGuard],
    loadComponent: () => import('./core/auth-pages').then((m) => m.ForgotPage) },
  { path: 'restablecer', title: 'Nueva contraseña · Sonder',
    loadComponent: () => import('./core/auth-pages').then((m) => m.ResetPage) },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./core/app-layout').then((m) => m.AppLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      { path: 'configuracion', title: 'Configuración · Sonder', loadComponent: () => import('./features/settings/configuration-page').then((m) => m.ConfigurationPage) },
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
