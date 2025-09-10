// src/app/features/admin/components/statistics/admin-stats.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../../auth/services/auth.service';
import { TerminalService } from '../../../terminals/services/terminal.service';
import { UserManagementService } from '../../services/user-management.service';
import { Subject, forkJoin } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { isHttpError, extractErrorMessage } from '../../../../shared/types/error.types';
import { DetailedUserStatistics } from '../../../../auth/models/user-profile.model';
import { PortService } from '../../../ports/services/port.service';

interface UserStats {
  totalUsers: number;
  enabledUsers: number;
  disabledUsers: number;
  operatorUsers: number;
  administratorUsers: number;
  unassignedUsers: number;
  usersByTerminal: { [terminalId: string]: number };
  usersByTerminalEnriched: {
    [terminalId: string]: {
      count: number;
      terminalName: string;
      portName: string;
    };
  };
}

interface SystemStats {
  users: UserStats;
  terminals: {
    total: number;
    active: number;
    inactive: number;
    byCargoType: { [type: string]: number };
    byPort: { [portId: string]: number };
    byPortEnriched: {
      [portId: string]: {
        count: number;
        portName: string;
      };
    };
  };
  overview: {
    totalPorts: number;
    totalVessels: number;
    activeOperators: number;
    systemHealth: 'excellent' | 'good' | 'warning' | 'critical';
  };
}

@Component({
  selector: 'app-admin-stats',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="admin-stats-container">
      <!-- Main Card - Structure identique aux ports -->
      <div class="main-card">
        
        <!-- Header - EXACTEMENT comme ports -->
        <div class="page-header">
          <div class="header-content">
            <div class="stats-icon">
              <img 
                src="/assets/dashboard.png" 
                alt="Statistics icon"
                class="stats-image"
                onerror="this.style.display='none'; this.nextElementSibling.style.display='flex'"
              />
              <div class="icon-fallback" style="display: none;">📊</div>
            </div>
            <div class="header-text">
              <h1 class="page-title">
                Tableau de Bord Statistiques
              </h1>
              <p class="page-subtitle">
                Vue d'ensemble du système Marsa Maroc
              </p>
            </div>
          </div>
          
          <div class="header-actions">
            <button 
              class="btn btn-outline"
              (click)="exportStats()"
              [disabled]="!stats"
              title="Exporter les statistiques">
              📤 Exporter
            </button>
            
            <button 
              class="btn btn-outline"
              routerLink="/admin"
              title="Retour au dashboard">
              ← Dashboard
            </button>
            
            <button 
              class="btn btn-primary" 
              (click)="refreshStats()" 
              [disabled]="loading">
              <span *ngIf="loading" class="loading-spinner"></span>
              {{ loading ? 'Actualisation...' : '🔄 Actualiser' }}
            </button>
          </div>
        </div>

        <!-- Loading State -->
        <div class="loading-container" *ngIf="loading && !stats">
          <div class="loading-spinner large"></div>
          <p>Chargement des statistiques...</p>
        </div>

        <!-- Error State -->
        <div *ngIf="error" class="error-message">
          <span class="error-icon">❌</span>
          {{ error }}
          <button class="btn" (click)="refreshStats()">
            Réessayer
          </button>
        </div>

        <!-- Statistics Content -->
        <div class="stats-content" *ngIf="stats && !error">
          
          <!-- System Health Overview -->
          <div class="stats-section">
            <h2>🏥 Santé du Système</h2>
            <div class="health-cards">
              <div class="health-card" [ngClass]="getHealthClass(stats.overview.systemHealth)">
                <div class="health-icon">
                  {{ getHealthIcon(stats.overview.systemHealth) }}
                </div>
                <div class="health-info">
                  <h3>{{ getHealthLabel(stats.overview.systemHealth) }}</h3>
                  <p>{{ getHealthDescription(stats.overview.systemHealth) }}</p>
                </div>
              </div>
              <div class="metric-card">
                <span class="metric-value">{{ stats.users.enabledUsers }}</span>
                <span class="metric-label">Utilisateurs Actifs</span>
              </div>
              <div class="metric-card">
                <span class="metric-value">{{ stats.terminals.active }}</span>
                <span class="metric-label">Terminaux Opérationnels</span>
              </div>
              <div class="metric-card">
                <span class="metric-value">{{ stats.overview.totalPorts }}</span>
                <span class="metric-label">Ports Connectés</span>
              </div>
            </div>
          </div>

          <!-- User Statistics -->
          <div class="stats-section">
            <h2>👥 Statistiques Utilisateurs</h2>
            <div class="stats-grid">
              
              <!-- User Overview -->
              <div class="stat-card overview-card">
                <div class="card-header">
                  <h3>Vue d'ensemble</h3>
                  <span class="total-count">{{ stats.users.totalUsers }}</span>
                </div>
                <div class="stat-bars">
                  <div class="stat-bar">
                    <label>Utilisateurs actifs</label>
                    <div class="bar-container">
                      <div 
                        class="bar-fill active" 
                        [style.width.%]="getPercentage(stats.users.enabledUsers, stats.users.totalUsers)"
                      ></div>
                    </div>
                    <span class="bar-value">{{ stats.users.enabledUsers }}</span>
                  </div>
                  <div class="stat-bar">
                    <label>Utilisateurs inactifs</label>
                    <div class="bar-container">
                      <div 
                        class="bar-fill inactive" 
                        [style.width.%]="getPercentage(stats.users.disabledUsers, stats.users.totalUsers)"
                      ></div>
                    </div>
                    <span class="bar-value">{{ stats.users.disabledUsers }}</span>
                  </div>
                </div>
              </div>

              <!-- Roles Distribution -->
              <div class="stat-card">
                <div class="card-header">
                  <h3>Répartition par Rôles</h3>
                </div>
                <div class="role-distribution">
                  <div class="role-item admin">
                    <div class="role-icon">👨‍💼</div>
                    <div class="role-info">
                      <span class="role-count">{{ stats.users.administratorUsers }}</span>
                      <span class="role-label">Administrateurs</span>
                    </div>
                    <div class="role-percentage">
                      {{ getPercentage(stats.users.administratorUsers, stats.users.totalUsers) }}%
                    </div>
                  </div>
                  <div class="role-item operator">
                    <div class="role-icon">👷‍♂️</div>
                    <div class="role-info">
                      <span class="role-count">{{ stats.users.operatorUsers }}</span>
                      <span class="role-label">Opérateurs</span>
                    </div>
                    <div class="role-percentage">
                      {{ getPercentage(stats.users.operatorUsers, stats.users.totalUsers) }}%
                    </div>
                  </div>
                </div>
              </div>

              <!-- Terminal Assignment -->
              <div class="stat-card">
                <div class="card-header">
                  <h3>Assignation Terminaux</h3>
                </div>
                <div class="terminal-stats">
                  <div class="assignment-overview">
                    <div class="assignment-item assigned">
                      <span class="count">{{ stats.users.totalUsers - stats.users.unassignedUsers }}</span>
                      <span class="label">Assignés</span>
                    </div>
                    <div class="assignment-item unassigned">
                      <span class="count">{{ stats.users.unassignedUsers }}</span>
                      <span class="label">Non assignés</span>
                    </div>
                  </div>
                  <div class="terminal-list" *ngIf="getObjectKeys(stats.users.usersByTerminalEnriched).length > 0">
                    <h4>Utilisateurs par Terminal</h4>
                    <div class="terminal-item" *ngFor="let item of getTerminalDistributionEnriched()">
                      <span class="terminal-name" [title]="item.terminalName">{{ item.terminalName }}</span>
                      <span class="user-count">{{ item.userCount }} utilisateur(s)</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Terminal Statistics -->
          <div class="stats-section">
            <h2>🚢 Statistiques Terminaux</h2>
            <div class="stats-grid">
              
              <!-- Terminal Overview -->
              <div class="stat-card">
                <div class="card-header">
                  <h3>Vue d'ensemble Terminaux</h3>
                  <span class="total-count">{{ stats.terminals.total }}</span>
                </div>
                <div class="terminal-overview">
                  <div class="overview-item active">
                    <div class="item-icon">✅</div>
                    <div class="item-info">
                      <span class="count">{{ stats.terminals.active }}</span>
                      <span class="label">Actifs</span>
                    </div>
                  </div>
                  <div class="overview-item inactive">
                    <div class="item-icon">⏸️</div>
                    <div class="item-info">
                      <span class="count">{{ stats.terminals.inactive }}</span>
                      <span class="label">Inactifs</span>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Cargo Types -->
              <div class="stat-card">
                <div class="card-header">
                  <h3>Types de Cargo</h3>
                </div>
                <div class="cargo-distribution">
                  <div class="cargo-item" *ngFor="let item of getCargoDistribution()">
                    <div class="cargo-icon">{{ getCargoIcon(item.type) }}</div>
                    <div class="cargo-info">
                      <span class="cargo-type">{{ item.type }}</span>
                      <span class="cargo-count">{{ item.count }} terminal(aux)</span>
                    </div>
                  </div>
                  <div class="no-data" *ngIf="getCargoDistribution().length === 0">
                    <p>Aucune donnée de cargo disponible</p>
                  </div>
                </div>
              </div>

              <!-- Port Distribution -->
              <div class="stat-card">
                <div class="card-header">
                  <h3>Répartition par Ports</h3>
                </div>
                <div class="port-distribution">
                  <div class="port-item" *ngFor="let item of getPortDistributionEnriched()">
                    <div class="port-info">
                      <span class="port-name" [title]="item.portName">{{ item.portName }}</span>
                      <span class="terminal-count">{{ item.terminalCount }} terminal(aux)</span>
                    </div>
                    <div class="port-percentage">
                      {{ getPercentage(item.terminalCount, stats.terminals.total) }}%
                    </div>
                  </div>
                  <div class="no-data" *ngIf="getPortDistributionEnriched().length === 0">
                    <p>Aucune donnée de port disponible</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Quick Actions -->
          <div class="stats-section">
            <h2>🚀 Actions Rapides</h2>
            <div class="quick-actions">
              <button class="action-btn" routerLink="/admin/users">
                <div class="action-icon">👥</div>
                <div class="action-info">
                  <span class="action-title">Gérer Utilisateurs</span>
                  <span class="action-desc">{{ stats.users.totalUsers }} utilisateurs</span>
                </div>
              </button>
              
              <button class="action-btn" routerLink="/admin/users/create">
                <div class="action-icon">➕</div>
                <div class="action-info">
                  <span class="action-title">Créer Utilisateur</span>
                  <span class="action-desc">Nouveau compte</span>
                </div>
              </button>
              
             
              
              
            </div>
          </div>

        </div>

        <!-- Footer -->
        <div class="stats-footer" *ngIf="stats">
          <p>Dernière mise à jour : {{ lastUpdate | date:'medium':'fr-FR' }}</p>
          <p>Prochaine actualisation automatique dans {{ getNextRefreshTime() }}</p>
        </div>

      </div>
    </div>
  `,
  styleUrls: ['./admin-stats.component.scss']
})
export class AdminStatsComponent implements OnInit, OnDestroy {
  stats: SystemStats | null = null;
  loading = false;
  error: string | null = null;
  lastUpdate = new Date();
  
  private destroy$ = new Subject<void>();
  private refreshInterval: any;

  constructor(
    private authService: AuthService,
    private terminalService: TerminalService,
    private userManagementService: UserManagementService,
    private portService: PortService
  ) {}

  ngOnInit(): void {
    this.loadStats();
    this.setupAutoRefresh();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
    }
  }

  private setupAutoRefresh(): void {
    // Auto-refresh every 5 minutes
    this.refreshInterval = setInterval(() => {
      this.loadStats(true); // Silent refresh
    }, 5 * 60 * 1000);
  }

  loadStats(silent = false): void {
    if (!silent) {
      this.loading = true;
      this.error = null;
    }

    forkJoin({
      userStats: this.userManagementService.getUserStatistics(),
      terminalStats: this.terminalService.getTerminalStats(),
      terminals: this.terminalService.getAllTerminals(),
      ports: this.portService.getAllPorts()
    }).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (data) => {
        this.processStatsEnriched(data);
        this.lastUpdate = new Date();
        console.log('✅ Statistics loaded successfully with enriched data');
      },
      error: (error) => {
        this.error = extractErrorMessage(error, 'Erreur lors du chargement des statistiques');
        console.error('❌ Error loading statistics:', error);
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

  private processStatsEnriched(data: any): void {
    const userStats: DetailedUserStatistics = data.userStats;
    const terminalStats = data.terminalStats || {};
    const terminals = data.terminals || [];
    const ports = data.ports || [];

    console.log('🔍 Debug - Données reçues:', {
      userStats: !!userStats,
      terminalsCount: terminals.length,
      portsCount: ports.length,
      sampleTerminal: terminals[0],
      samplePort: ports[0]
    });

    // Créer un index des ports pour un accès rapide
    const portMap = new Map<number, any>();
    ports.forEach((port: any) => {
      portMap.set(port.id, port);
      console.log(`📍 Port indexé: ${port.id} = ${port.designation || port.name}`);
    });

    // Calculate terminal distribution
    const terminalsByCargoType: { [type: string]: number } = {};
    const terminalsByPort: { [portId: string]: number } = {};
    const terminalsByPortEnriched: { [portId: string]: { count: number; portName: string; } } = {};
    let activeTerminals = 0;

    // Créer un map des terminaux pour enrichissement
    const terminalMap = new Map<number, any>();
    terminals.forEach((terminal: any) => {
      terminalMap.set(terminal.id, terminal);
      
      console.log(`🏢 Terminal ${terminal.id}: portId=${terminal.portId}, designation=${terminal.designation}`);
      
      // Count by cargo type
      if (terminal.cargoTypeCode) {
        terminalsByCargoType[terminal.cargoTypeCode] = 
          (terminalsByCargoType[terminal.cargoTypeCode] || 0) + 1;
      }
      
      // Count by port (avec enrichissement IMMÉDIAT)
      if (terminal.portId) {
        const portId = terminal.portId.toString();
        
        terminalsByPort[portId] = (terminalsByPort[portId] || 0) + 1;
        
        // CORRECTION: Récupération immédiate du nom du port
        let portName = `Port ${terminal.portId}`; // Valeur par défaut
        
        // Rechercher le port dans l'index
        const port = portMap.get(terminal.portId);
        if (port) {
          portName = port.designation || port.name || portName;
          console.log(`✅ Port trouvé: ${terminal.portId} → ${portName}`);
        } else {
          console.log(`❌ Port non trouvé dans l'index: ${terminal.portId}`);
          
          // Essayer de récupérer depuis les données du terminal
          if (terminal.port?.designation) {
            portName = terminal.port.designation;
          } else if (terminal.portDesignation) {
            portName = terminal.portDesignation;
          } else if (terminal.port?.name) {
            portName = terminal.port.name;
          }
          console.log(`🔧 Fallback nom de port: ${portName}`);
        }
        
        terminalsByPortEnriched[portId] = {
          count: (terminalsByPortEnriched[portId]?.count || 0) + 1,
          portName: portName
        };
        
        console.log(`📊 Port enrichi: ${portId} = ${portName} (${terminalsByPortEnriched[portId].count} terminaux)`);
      }
      
      // Count active terminals
      if (terminal.statut === 'ACTIF' || terminal.operational) {
        activeTerminals++;
      }
    });

    // Enrichissement des statistiques utilisateurs par terminal
    const usersByTerminalEnriched: { [terminalId: string]: { count: number; terminalName: string; portName: string; } } = {};
    
    if (userStats.usersByTerminal) {
      Object.entries(userStats.usersByTerminal).forEach(([terminalId, terminalData]) => {
        const terminal = terminalMap.get(parseInt(terminalId));
        
        // Récupération du nom du port pour l'utilisateur
        let portName = 'Non assigné';
        if (terminal && terminal.portId) {
          const port = portMap.get(terminal.portId);
          if (port) {
            portName = port.designation || port.name || `Port ${terminal.portId}`;
          }
        }
        
        usersByTerminalEnriched[terminalId] = {
          count: terminalData.count,
          terminalName: terminalData.terminal?.designation || terminal?.designation || `Terminal ${terminalId}`,
          portName: portName
        };
      });
    }

    // Construire l'objet stats final
    const newStats: SystemStats = {
      users: {
        totalUsers: userStats.totalUsers || 0,
        enabledUsers: userStats.enabledUsers || 0,
        disabledUsers: userStats.disabledUsers || 0,
        operatorUsers: userStats.operatorUsers || 0,
        administratorUsers: userStats.administratorUsers || 0,
        unassignedUsers: userStats.unassignedUsers || 0,
        usersByTerminal: {},
        usersByTerminalEnriched: usersByTerminalEnriched
      },
      terminals: {
        total: terminals.length,
        active: activeTerminals,
        inactive: terminals.length - activeTerminals,
        byCargoType: terminalsByCargoType,
        byPort: terminalsByPort,
        byPortEnriched: terminalsByPortEnriched
      },
      overview: {
        totalPorts: Object.keys(terminalsByPort).length,
        totalVessels: 0,
        activeOperators: userStats.operatorUsers || 0,
        systemHealth: this.calculateSystemHealth(userStats, terminals)
      }
    };

    console.log('📊 Stats finales construites:', {
      totalPorts: newStats.overview.totalPorts,
      byPortEnriched: newStats.terminals.byPortEnriched,
      samplePortEnriched: Object.entries(newStats.terminals.byPortEnriched)[0]
    });

    this.stats = newStats;
  }

  private calculateSystemHealth(userStats: any, terminals: any[]): 'excellent' | 'good' | 'warning' | 'critical' {
    const activeUserRate = userStats.totalUsers > 0 ? 
      (userStats.enabledUsers / userStats.totalUsers) : 0;
    const activeTerminalRate = terminals.length > 0 ? 
      (terminals.filter(t => t.statut === 'ACTIF').length / terminals.length) : 0;
    
    const averageHealth = (activeUserRate + activeTerminalRate) / 2;
    
    if (averageHealth >= 0.9) return 'excellent';
    if (averageHealth >= 0.75) return 'good';
    if (averageHealth >= 0.5) return 'warning';
    return 'critical';
  }

  refreshStats(): void {
    this.loadStats();
  }

  exportStats(): void {
    if (!this.stats) return;
    
    // Create a simple text export for now
    const exportData = {
      timestamp: new Date().toISOString(),
      users: this.stats.users,
      terminals: this.stats.terminals,
      overview: this.stats.overview
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `marsa-maroc-stats-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    console.log('📊 Statistics exported');
  }

  // Utility methods
  getPercentage(value: number, total: number): number {
    return total > 0 ? Math.round((value / total) * 100) : 0;
  }

  getHealthClass(health: string): string {
    const classes: { [key: string]: string } = {
      'excellent': 'health-excellent',
      'good': 'health-good',
      'warning': 'health-warning',
      'critical': 'health-critical'
    };
    return classes[health] || 'health-unknown';
  }

  getHealthIcon(health: string): string {
    const icons: { [key: string]: string } = {
      'excellent': '🟢',
      'good': '🟡',
      'warning': '🟠',
      'critical': '🔴'
    };
    return icons[health] || '⚪';
  }

  getHealthLabel(health: string): string {
    const labels: { [key: string]: string } = {
      'excellent': 'Excellent',
      'good': 'Bon',
      'warning': 'Attention',
      'critical': 'Critique'
    };
    return labels[health] || 'Inconnu';
  }

  getHealthDescription(health: string): string {
    const descriptions: { [key: string]: string } = {
      'excellent': 'Tous les systèmes fonctionnent parfaitement',
      'good': 'Les systèmes fonctionnent normalement',
      'warning': 'Surveillance recommandée',
      'critical': 'Intervention nécessaire'
    };
    return descriptions[health] || 'État indéterminé';
  }

  getTerminalDistributionEnriched(): Array<{ terminalName: string; userCount: number; portName: string }> {
    if (!this.stats?.users.usersByTerminalEnriched) return [];
    
    return Object.entries(this.stats.users.usersByTerminalEnriched)
      .map(([terminalId, data]) => ({
        terminalName: data.terminalName,
        userCount: data.count,
        portName: data.portName
      }))
      .sort((a, b) => b.userCount - a.userCount);
  }

  getCargoDistribution(): Array<{ type: string; count: number }> {
    if (!this.stats?.terminals.byCargoType) return [];
    
    return Object.entries(this.stats.terminals.byCargoType)
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count);
  }

  getPortDistributionEnriched(): Array<{ portName: string; terminalCount: number }> {
    console.log('🔍 getPortDistributionEnriched appelée');
    
    if (!this.stats?.terminals.byPortEnriched) {
      console.log('❌ Pas de données byPortEnriched');
      console.log('Stats disponibles:', this.stats);
      return [];
    }
    
    console.log('📊 Données byPortEnriched:', this.stats.terminals.byPortEnriched);
    
    const distribution = Object.entries(this.stats.terminals.byPortEnriched)
      .map(([portId, data]) => {
        console.log(`📊 Port ${portId}: ${data.portName} (${data.count} terminaux)`);
        return {
          portName: data.portName,
          terminalCount: data.count
        };
      })
      .sort((a, b) => b.terminalCount - a.terminalCount);
    
    console.log('📊 Distribution finale:', distribution);
    return distribution;
  }

  getCargoIcon(cargoType: string): string {
    const icons: { [key: string]: string } = {
      'CONTENEUR': '📦',
      'VRAC_SOLIDE': '🏗️',
      'VRAC_LIQUIDE': '🛢️',
      'COLIS': '📋',
      'AUTOMOBILE': '🚗',
      'PASSAGERS': '👥'
    };
    return icons[cargoType] || '📦';
  }

  getNextRefreshTime(): string {
    // Calculate time until next refresh (5 minutes from last update)
    const nextRefresh = new Date(this.lastUpdate.getTime() + 5 * 60 * 1000);
    const now = new Date();
    const diff = nextRefresh.getTime() - now.getTime();
    
    if (diff <= 0) return 'Maintenant';
    
    const minutes = Math.floor(diff / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    return `${minutes}m ${seconds}s`;
  }

  getObjectKeys(obj: any): string[] {
    return Object.keys(obj || {});
  }
}