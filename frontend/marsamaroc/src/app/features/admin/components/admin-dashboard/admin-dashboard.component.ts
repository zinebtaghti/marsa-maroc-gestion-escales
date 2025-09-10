// src/app/features/admin/components/admin-dashboard/admin-dashboard.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../../auth/services/auth.service';
import { UserProfile } from '../../../../auth/models/user-profile.model';

interface AdminCard {
  title: string;
  description: string;
  route: string;
  icon: string;
  color: string;
  count?: number;
  loading?: boolean;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="admin-dashboard">
      <div class="dashboard-header">
        <h1>Administration - Marsa Maroc</h1>
        <p>Panneau de contrôle administrateur</p>
      </div>

      <div class="dashboard-grid">
        <!-- Card Gestion des Utilisateurs -->
        <div class="admin-card users-card">
          <div class="card-header">
            <div class="card-icon">
              <span class="icon">👥</span>
            </div>
            <div class="card-info">
              <h3>Gestion des Utilisateurs</h3>
              <p>Créer, modifier et gérer les comptes utilisateurs</p>
            </div>
          </div>
          <div class="card-stats" *ngIf="userStats">
            <div class="stat-item">
              <span class="stat-value">{{ userStats.total || 0 }}</span>
              <span class="stat-label">Utilisateurs</span>
            </div>
            <div class="stat-item">
              <span class="stat-value">{{ userStats.active || 0 }}</span>
              <span class="stat-label">Actifs</span>
            </div>
          </div>
          <div class="card-actions">
            <button 
              class="btn btn-primary" 
              routerLink="/admin/users"
            >
              Gérer les utilisateurs
            </button>
            <button 
              class="btn btn-success" 
              routerLink="/admin/users/create"
            >
              + Créer un utilisateur
            </button>
          </div>
        </div>

        <!-- Card Gestion des Ports -->
        

        <!-- Card Gestion des Terminaux -->
        

        <!-- Card Gestion des Navires -->
       

        <!-- Card Types de Cargo -->
        

        <!-- Card Statistiques -->
        <div class="admin-card stats-card">
          <div class="card-header">
            <div class="card-icon">
              <span class="icon">📊</span>
            </div>
            <div class="card-info">
              <h3>Statistiques</h3>
              <p>Rapports et analyses du système</p>
            </div>
          </div>
          <div class="card-actions">
            <button 
              class="btn btn-primary" 
              routerLink="/admin/statistics"
            >
              Voir les statistiques
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./admin-dashboard.component.scss']
})
export class AdminDashboardComponent implements OnInit {
  currentUser: UserProfile | null = null;
  userStats: { total: number; active: number; inactive: number } | null = null;
  loading = false;

  constructor(private authService: AuthService) {}

  ngOnInit(): void {
    this.loadCurrentUser();
    this.loadUserStats();
  }

  private loadCurrentUser(): void {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
    });
  }

  private loadUserStats(): void {
    this.loading = true;
    this.authService.getUserStatistics().subscribe({
      next: (stats) => {
        this.userStats = {
          total: stats.userStats?.totalUsers || 0,
          active: stats.userStats?.enabledUsers || 0,
          inactive: stats.userStats?.disabledUsers || 0
        };
      },
      error: (error) => {
        console.error('Erreur lors du chargement des statistiques:', error);
        this.userStats = { total: 0, active: 0, inactive: 0 };
      },
      complete: () => {
        this.loading = false;
      }
    });
  }
}