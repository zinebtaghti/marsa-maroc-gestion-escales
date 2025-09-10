// src/app/features/terminals/terminals.routes.ts - VERSION FINALE CORRIGÉE
import { Routes } from '@angular/router';
import { AuthGuard } from '../../auth/guards/auth.guard';
import { RoleGuard } from '../../auth/guards/role.guard';

export const terminalsRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./components/terminal-list/terminal-list.component').then(c => c.TerminalListComponent),
    //canActivate: [AuthGuard]
  },
  {
    path: 'new',
    loadComponent: () => import('./components/terminal-form/terminal-form.component').then(c => c.TerminalFormComponent),
    //canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMINISTRATOR'] }
  },
  {
    path: 'search',
    loadComponent: () => import('./components/terminal-search/terminal-search.component').then(c => c.TerminalSearchComponent),
   // canActivate: [AuthGuard]
  },
  {
    path: ':id',
    loadComponent: () => import('./components/terminal-detail/terminal-detail.component').then(c => c.TerminalDetailComponent),
   // canActivate: [AuthGuard]
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./components/terminal-form/terminal-form.component').then(c => c.TerminalFormComponent),
   // canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMINISTRATOR'] }
  },
  // 🔥 ROUTES POUR QUAIS ET PARCS - CORRIGÉES
  {
    path: ':id/quais',
    loadComponent: () => import('./components/quai-management/quai-management.component').then(c => c.QuaiManagementComponent),
    //canActivate: [AuthGuard]
  },
  {
    path: ':id/parcs',
    loadComponent: () => import('./components/parc-management/parc-management.component').then(c => c.ParcManagementComponent),
    //canActivate: [AuthGuard]
  }
  // 🔥 NOTE: Route quai-detail supprimée car le composant n'existe pas encore
  // Décommentez si vous créez ce composant plus tard :
  // {
  //   path: ':terminalId/quais/:quaiId',
  //   loadComponent: () => import('./components/quai-detail/quai-detail.component').then(c => c.QuaiDetailComponent),
  //   canActivate: [AuthGuard]
  // }
];