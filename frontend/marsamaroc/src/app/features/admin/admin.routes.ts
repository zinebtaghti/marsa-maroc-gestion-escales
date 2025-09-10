// src/app/features/admin/admin.routes.ts
import { Routes } from '@angular/router';
import { AuthGuard } from '../../auth/guards/auth.guard';
import { RoleGuard } from '../../auth/guards/role.guard';

export const adminRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./components/admin-dashboard/admin-dashboard.component')
      .then(m => m.AdminDashboardComponent),
    //canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMINISTRATOR'] }
  },
  {
    path: 'users',
    loadComponent: () => import('./components/user-management/user-list/user-list.component')
      .then(m => m.UserListComponent),
    //canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMINISTRATOR'] }
  },
  {
    path: 'users/create',
    loadComponent: () => import('./components/user-management/user-form/user-form.component')
      .then(m => m.UserFormComponent),
    //canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMINISTRATOR'] }
  },
  {
    path: 'users/:id/edit',
    loadComponent: () => import('./components/user-management/user-form/user-form.component')
      .then(m => m.UserFormComponent),
    //canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMINISTRATOR'] }
  },
  {
    path: 'users/:id',
    loadComponent: () => import('./components/user-management/user-detail/user-detail.component')
      .then(m => m.UserDetailComponent),
    //canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMINISTRATOR'] }
  },
  {
    path: 'statistics',
    loadComponent: () => import('./components/statistics/admin-stats.component')
      .then(m => m.AdminStatsComponent),
    //canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMINISTRATOR'] }
  },
  {
    path: '**',
    redirectTo: ''
  }
];