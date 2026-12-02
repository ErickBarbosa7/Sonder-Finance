import { CanActivateFn, Routes } from '@angular/router';
import { inject } from '@angular/core';
import { authGuard, guestGuard, goToLanding, LANDING_URL } from 'ui';

const PRODUCT = { product: 'Suppliers' };

/** Redirige al login de la landing sin renderizar SdLoginPage (evita flash azul). */
const loginRedirectGuard: CanActivateFn = (route) => {
  const landing = inject(LANDING_URL);
  if (landing) {
    goToLanding(landing, 'suppliers', {
      volver: route.queryParams['volver'],
      expirada: route.queryParams['expirada'],
    });
    return false;
  }
  return true;
};

export const routes: Routes = [
  { path: 'entrar', title: 'Entrando · Sonder', loadComponent: () => import('./core/auth-pages').then((m) => m.HandoffPage) },
  { path: 'login', title: 'Iniciar sesión · Sonder', canActivate: [loginRedirectGuard, guestGuard], data: PRODUCT,
    loadComponent: () => import('./core/auth-pages').then((m) => m.LoginPage) },
  { path: 'registro', title: 'Registro de proveedor · Sonder', canActivate: [guestGuard],
    loadComponent: () => import('./features/register/register-page').then((m) => m.RegisterPage) },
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
      { path: 'rfqs', title: 'Solicitudes de cotización · Sonder', loadComponent: () => import('./features/rfqs/rfqs-page').then((m) => m.RfqsPage) },
      { path: 'rfqs/:id', title: 'Cotizar · Sonder', loadComponent: () => import('./features/rfqs/rfq-page').then((m) => m.RfqPage) },
      { path: 'ordenes', title: 'Órdenes de compra · Sonder', loadComponent: () => import('./features/orders/orders-page').then((m) => m.OrdersPage) },
      { path: 'ordenes/:id', title: 'Orden de compra · Sonder', loadComponent: () => import('./features/orders/order-page').then((m) => m.OrderPage) },
      { path: 'invitaciones', title: 'Empresas · Sonder', loadComponent: () => import('./features/portal/invitations-page').then((m) => m.InvitationsPage) },
      { path: 'perfil', title: 'Perfil · Sonder', loadComponent: () => import('./features/portal/profile-page').then((m) => m.ProfilePage) },
    ],
  },
  { path: '**', redirectTo: '' },
];
