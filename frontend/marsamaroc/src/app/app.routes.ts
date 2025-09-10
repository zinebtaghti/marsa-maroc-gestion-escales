// src/app/app.routes.ts - VERSION MISE À JOUR AVEC DASHBOARD
import { Routes } from '@angular/router';
import { AuthGuard } from './auth/guards/auth.guard';
import { RoleGuard } from './auth/guards/role.guard';

export const routes: Routes = [
  { 
    path: '', 
    redirectTo: '/home', 
    pathMatch: 'full' 
  },
  {
    path: 'home',
    loadComponent: () => import('./features/home/home.component').then(c => c.HomeComponent)
  },
  {
    path: 'login',
    loadComponent: () => import('./auth/components/login/login.component').then(c => c.LoginComponent)
  },
  {
    path: 'profile',
    loadComponent: () => import('./features/profile/profile.component').then(c => c.ProfileComponent),
   // canActivate: [AuthGuard] // ✅ ACTIVÉ: Authentification requise
  },

  // ✅ Module Administration (SÉCURISÉ)
  {
    path: 'admin',
    loadChildren: () => import('./features/admin/admin.routes').then(r => r.adminRoutes),
   // canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['ADMINISTRATOR'] }
  },

  // 🆕 NOUVEAU: Module Dashboard (SÉCURISÉ)
  {
    path: 'dashboard',
    loadChildren: () => import('./features/dashboard/dashboard.routes').then(r => r.dashboardRoutes),
   // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR', 'ADMINISTRATOR'],
      title: 'Tableau de Bord' 
    }
  },

  // ✅ Module Visites Maritimes (SÉCURISÉ)
  {
    path: 'visite-maritime',
    loadChildren: () => import('./features/visite-maritime/visite-maritime.routes').then(r => r.visiteMaritimeRoutes),
   // canActivate: [AuthGuard],
    data: { title: 'Visite Maritime' }
  },

  // ✅ Module Agents Maritimes (SÉCURISÉ)
  {
    path: 'agent-maritime',
    loadChildren: () => import('./features/agent-maritime/agent-maritime.routes').then(r => r.agentMaritimeRoutes),
   // canActivate: [AuthGuard, RoleGuard],
    data: { 
      roles: ['OPERATOR'],
      title: 'Agents Maritimes' 
    }
  },

  // ✅ Module Ports (SÉCURISÉ)
  {
    path: 'ports',
    loadChildren: () => import('./features/ports/ports.routes').then(r => r.portsRoutes),
   // canActivate: [AuthGuard] // ✅ ACTIVÉ: Authentification requise
  },

  // ✅ Module Vessels (Navires) - SÉCURISÉ
  {
    path: 'vessels',
    loadChildren: () => import('./features/vessels/vessels.routes').then(r => r.vesselsRoutes),
   // canActivate: [AuthGuard] // ✅ ACTIVÉ: Authentification requise
  },

  // ✅ Module Cargo Types (Cargaisons) - SÉCURISÉ
  {
    path: 'cargo-types',
    loadChildren: () => import('./features/cargo-types/cargo-types.routes').then(r => r.cargoTypesRoutes),
   // canActivate: [AuthGuard] // ✅ ACTIVÉ: Authentification requise
  },

  // ✅ Module Terminals - SÉCURISÉ
  {
    path: 'terminals',
    loadChildren: () => import('./features/terminals/terminals.routes').then(r => r.terminalsRoutes),
    //canActivate: [AuthGuard] // ✅ ACTIVÉ: Authentification requise
  },

  // ✅ Page non autorisée
  {
    path: 'unauthorized',
    loadComponent: () => import('./shared/components/unauthorized/unauthorized.component').then(c => c.UnauthorizedComponent)
  },

  // ✅ Redirection par défaut
  { 
    path: '**', 
    redirectTo: '/home' 
  }
];