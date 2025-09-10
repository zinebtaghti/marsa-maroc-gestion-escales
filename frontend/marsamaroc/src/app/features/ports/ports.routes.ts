import { Routes } from '@angular/router';
import { AuthGuard } from '../../auth/guards/auth.guard';
import { RoleGuard } from '../../auth/guards/role.guard';

export const portsRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./ports.component').then(c => c.PortsComponent),
    //canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMINISTRATOR', 'OPERATOR'] }
  },
  {
    path: 'new',
    loadComponent: () => import('../ports/components/port-form/port-form.component').then(c => c.PortFormComponent),
    //canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMINISTRATOR'] }
  },
  {
    path: ':id',
    loadComponent: () => import('../ports/components/port-details/port-details.component').then(c => c.PortDetailsComponent),
    //canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMINISTRATOR', 'OPERATOR'] }
  },
  {
    path: ':id/edit',
    loadComponent: () => import('../ports/components/port-form/port-form.component').then(c => c.PortFormComponent),
    //canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMINISTRATOR'] }
  },
  {
    path: ':id/quais',
    loadComponent: () => import('../ports/components/quais-management/quais-management.component').then(c => c.QuaisManagementComponent),
    //canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMINISTRATOR', 'OPERATOR'] }
  },
  {
    path: ':id/parcs',
    loadComponent: () => import('../ports/components/parcs-management/parcs-management.component').then(c => c.ParcsManagementComponent),
    //canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMINISTRATOR', 'OPERATOR'] }
  },
  {
    path: ':portId/quais/:quaiId',
    loadComponent: () => import('../ports/components/quai-details/quai-details.component').then(c => c.QuaiDetailsComponent),
    //canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMINISTRATOR', 'OPERATOR'] }
  }
];
/*import { Routes } from '@angular/router';

export const portsRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./ports-emergency.component').then(c => c.PortsEmergencyComponent)
  }
];*/