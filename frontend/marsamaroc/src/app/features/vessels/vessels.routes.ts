// src/app/features/vessels/vessels.routes.ts
import { Routes } from '@angular/router';
import { AuthGuard } from '../../auth/guards/auth.guard';
import { RoleGuard } from '../../auth/guards/role.guard';

export const vesselsRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./components/vessel-list/vessel-list.component').then(c => c.VesselListComponent),
    // canActivate: [AuthGuard],
    data: { 
      title: 'Liste des Navires',
      breadcrumb: 'Navires'
    }
  },
  {
    path: 'new',
    loadComponent: () => import('./components/vessel-form/vessel-form.component').then(c => c.VesselFormComponent),
    // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR'],
      title: 'Nouveau Navire',
      breadcrumb: 'Nouveau'
    }
  },
  {
    path: 'search',
    loadComponent: () => import('./components/vessel-search/vessel-search.component').then(c => c.VesselSearchComponent),
    // canActivate: [AuthGuard],
    data: { 
      title: 'Recherche de Navires',
      breadcrumb: 'Recherche'
    }
  },
  {
    path: 'stats',
    loadComponent: () => import('./components/vessel-stats/vessel-stats.component').then(c => c.VesselStatsComponent),
    // canActivate: [AuthGuard],
    data: { 
      title: 'Statistiques des Navires',
      breadcrumb: 'Statistiques'
    }
  },
  {
    path: ':id',
    loadComponent: () => import('./components/vessel-detail/vessel-detail.component').then(c => c.VesselDetailComponent),
    // canActivate: [AuthGuard],
    data: { 
      title: 'Détails du Navire',
      breadcrumb: 'Détails'
    }
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./components/vessel-form/vessel-form.component').then(c => c.VesselFormComponent),
    // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR'],
      title: 'Modifier le Navire',
      breadcrumb: 'Modifier'
    }
  }
];