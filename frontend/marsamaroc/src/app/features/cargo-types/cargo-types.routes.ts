// src/app/features/cargo-types/cargo-types.routes.ts

import { Routes } from '@angular/router';
import { AuthGuard } from '../../auth/guards/auth.guard';
import { RoleGuard } from '../../auth/guards/role.guard';

export const cargoTypesRoutes: Routes = [
  {
    path: '',
    redirectTo: 'list',
    pathMatch: 'full'
  },
  {
    path: 'list',
    loadComponent: () => import('./components/cargo-type-list/cargo-type-list.component')
      .then(c => c.CargoTypeListComponent),
    //canActivate: [AuthGuard],
    data: { 
      title: 'Types de Cargaison',
      breadcrumb: 'Liste'
    }
  },
  {
    path: 'view/:id',
    loadComponent: () => import('./components/cargo-type-detail/cargo-type-detail.component')
      .then(c => c.CargoTypeDetailComponent),
    //canActivate: [AuthGuard],
    data: { 
      title: 'Détails Type de Cargaison',
      breadcrumb: 'Détails'
    }
  },
  {
    path: 'create',
    loadComponent: () => import('./components/cargo-type-form/cargo-type-form.component')
      .then(c => c.CargoTypeFormComponent),
    //canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['ADMINISTRATOR'],
      title: 'Nouveau Type de Cargaison',
      breadcrumb: 'Nouveau'
    }
  },
  {
    path: 'edit/:id',
    loadComponent: () => import('./components/cargo-type-form/cargo-type-form.component')
      .then(c => c.CargoTypeFormComponent),
   // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['ADMINISTRATOR'],
      title: 'Modifier Type de Cargaison',
      breadcrumb: 'Modifier'
    }
  },
  {
    path: 'search',
    loadComponent: () => import('./components/cargo-type-search/cargo-type-search.component')
      .then(c => c.CargoTypeSearchComponent),
    //canActivate: [AuthGuard],
    data: { 
      title: 'Recherche Types de Cargaison',
      breadcrumb: 'Recherche'
    }
  }
];