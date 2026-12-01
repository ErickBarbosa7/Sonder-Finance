import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'inicio' },
  { path: 'inicio', title: 'Inicio · Sonder', loadComponent: () => import('./features/home/home').then((m) => m.Home) },
  { path: '**', redirectTo: 'inicio' },
];
