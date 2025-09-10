// src/app/features/dashboard/dashboard.routes.ts
import { Routes } from '@angular/router';
import { AuthGuard } from '../../auth/guards/auth.guard';
import { RoleGuard } from '../../auth/guards/role.guard';

export const dashboardRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./dashboard.component').then(c => c.DashboardComponent),
    //canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR', 'ADMINISTRATOR'],
      title: 'Tableau de Bord'
    }
  }
];