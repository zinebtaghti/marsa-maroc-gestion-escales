// src/app/features/agent-maritime/agent-maritime.routes.ts
import { Routes } from '@angular/router';
import { AuthGuard } from '../../auth/guards/auth.guard';
import { RoleGuard } from '../../auth/guards/role.guard';

export const agentMaritimeRoutes: Routes = [
  {
    path: '',
    redirectTo: 'list',
    pathMatch: 'full'
  },
  {
    path: 'list',
    loadComponent: () => import('./components/agent-maritime-list/agent-maritime-list.component').then(c => c.AgentMaritimeListComponent),
    // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR'],
      title: 'Liste des Agents Maritimes',
      breadcrumb: 'Agents Maritimes'
    }
  },
  {
    path: 'create',
    loadComponent: () => import('./components/agent-maritime-create/agent-maritime-create.component').then(c => c.AgentMaritimeCreateComponent),
    // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR'],
      title: 'Créer un Agent Maritime',
      breadcrumb: 'Créer Agent'
    }
  },
  {
    path: ':id',
    loadComponent: () => import('./components/agent-maritime-detail/agent-maritime-detail.component').then(c => c.AgentMaritimeDetailComponent),
    // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR', 'ADMINISTRATOR'],
      title: 'Détail Agent Maritime',
      breadcrumb: 'Détail Agent'
    }
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./components/agent-maritime-edit/agent-maritime-edit.component').then(c => c.AgentMaritimeEditComponent),
    // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR'],
      title: 'Modifier Agent Maritime',
      breadcrumb: 'Modifier Agent'
    }
  }
];