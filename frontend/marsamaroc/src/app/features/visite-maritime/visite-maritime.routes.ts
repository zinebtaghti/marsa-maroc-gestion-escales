import { Routes } from '@angular/router';
import { AuthGuard } from '../../auth/guards/auth.guard';
import { RoleGuard } from '../../auth/guards/role.guard';

export const visiteMaritimeRoutes: Routes = [
  {
    path: '',
    redirectTo: 'consulter',
    pathMatch: 'full'
  },
  {
    path: 'creer-ad',
    loadComponent: () => import('./components/creer-ad/creer-ad.component').then(c => c.CreerADComponent),
    // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR'],
      title: 'Créer AD',
      breadcrumb: 'Créer AD'
    }
  },
  {
    path: 'consulter',
    loadComponent: () => import('./components/consulter-visites/consulter-visites.component').then(c => c.ConsulterVisitesComponent),
    // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR', 'ADMINISTRATOR'],
      title: 'Consulter Visites',
      breadcrumb: 'Consulter Visites'
    }
  },
  {
    path: 'consulter/:id',
    loadComponent: () => import('./components/detail-visite/detail-visite.component').then(c => c.DetailVisiteComponent),
    // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR', 'ADMINISTRATOR'],
      title: 'Détail Visite',
      breadcrumb: 'Détail Visite'
    }
  },
  {
    path: 'ajouter-dap/:visiteId',
    loadComponent: () => import('./components/ajouter-dap/ajouter-dap.component').then(c => c.AjouterDAPComponent),
    // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR'],
      title: 'Ajouter DAP',
      breadcrumb: 'Ajouter DAP'
    }
  },
  
  // ===== NOUVELLES ROUTES POUR DÉCLARATION MARCHANDISE =====
  {
    path: 'declaration',
    loadComponent: () => import('./components/consulter-declaration/consulter-declaration.component').then(c => c.ConsulterDeclarationComponent),
    // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR', 'ADMINISTRATOR'],
      title: 'Consulter Déclarations Marchandise',
      breadcrumb: 'Déclarations Marchandise'
    }
  },
  {
    path: 'declaration/:visiteId',
    loadComponent: () => import('./components/detail-declaration/detail-declaration.component').then(c => c.DetailDeclarationComponent),
    // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR', 'ADMINISTRATOR'],
      title: 'Détail Déclaration Marchandise',
      breadcrumb: 'Détail Déclaration'
    }
  },
  {
    path: 'declaration/creer/:visiteId',
    loadComponent: () => import('./components/creer-declaration/creer-declaration.component').then(c => c.CreerDeclarationComponent),
    // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR'],
      title: 'Créer Déclaration Marchandise',
      breadcrumb: 'Créer Déclaration'
    }
  },
  
  // Routes spécialisées pour les éléments de déclaration
  {
    path: 'declaration/:visiteId/connaissement',
    loadComponent: () => import('./components/gestion-connaissement/gestion-connaissement.component').then(c => c.GestionConnaissementComponent),
    // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR'],
      title: 'Gestion Connaissements',
      breadcrumb: 'Connaissements'
    }
  },
  {
    path: 'declaration/:visiteId/conteneur',
    loadComponent: () => import('./components/gestion-conteneur/gestion-conteneur.component').then(c => c.GestionConteneurComponent),
    // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR'],
      title: 'Gestion Conteneurs',
      breadcrumb: 'Conteneurs'
    }
  },
  {
    path: 'declaration/:visiteId/roro',
    loadComponent: () => import('./components/gestion-roro/gestion-roro.component').then(c => c.GestionRoRoComponent),
    // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR'],
      title: 'Gestion RoRo',
      breadcrumb: 'RoRo'
    }
  },
  {
    path: 'declaration/:visiteId/divers',
    loadComponent: () => import('./components/gestion-divers/gestion-divers.component').then(c => c.GestionDiversComponent),
    // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR'],
      title: 'Gestion Marchandises Diverses',
      breadcrumb: 'Marchandises Diverses'
    }
  }
];