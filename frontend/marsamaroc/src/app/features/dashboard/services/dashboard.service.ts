import { Injectable } from '@angular/core';
import { Observable, forkJoin, of } from 'rxjs';
import { map, catchError, timeout, tap } from 'rxjs/operators';
import { AgentMaritimeService, AgentMaritimeStatistics } from '../../agent-maritime/services/agent-maritime.service';
import { CargoTypeService } from '../../cargo-types/services/cargo-type.service';
import { PortService } from '../../ports/services/port.service';
import { TerminalService } from '../../terminals/services/terminal.service';
import { TerminalStats } from '../../terminals/models/terminal.model';
import { VesselService } from '../../vessels/services/vessel.service';
import { VisiteMaritimeService, VisiteMaritimeDto, StatutVisiteMaritime, TypeVisite } from '../../visite-maritime/services/visite-maritime.service';

export interface DashboardStats {
  totalPorts: number;
  totalTerminals: number;
  totalVessels: number;
  totalAgentsMaritimes: number;
  totalCargoTypes: number;
  totalVisitesActives: number;
  totalVisitesMonth: number;
  averageProcessingTime: number;
  terminalOccupancyRate: number;
  activeAgentsPercentage: number;
  waitingVessels: number;
  totalPortCapacity: number;
  todayProcessedVessels: number;
}

export interface QuickMetric {
  id: string;
  title: string;
  value: number;
  subtitle: string;
  icon: string;
  color: string;
  route?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

export interface ChartData {
  visitesByStatut: {label: string, value: number}[];
  terminalActivity: {name: string, utilization: number, color: string}[];
  vesselsByCategory: {label: string, value: number}[];
  agentPerformance: {name: string, value: number}[];
}

export interface ActivityItem {
  id: string;
  type: 'visite' | 'vessel' | 'terminal' | 'agent' | 'port';
  title: string;
  description: string;
  timestamp: Date;
  status: 'success' | 'warning' | 'info' | 'error';
  icon: string;
  entityId?: number;
  route?: string;
}

export interface AlertItem {
  id: string;
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  type: 'info' | 'warning' | 'error' | 'success';
  icon: string;
  timestamp: Date;
  dismissible: boolean;
  actionLabel?: string;
  actionRoute?: string;
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  constructor(
    private agentMaritimeService: AgentMaritimeService,
    private cargoTypeService: CargoTypeService,
    private portService: PortService,
    private terminalService: TerminalService,
    private vesselService: VesselService,
    private visiteMaritimeService: VisiteMaritimeService
  ) {}

  getDashboardData(): Observable<DashboardStats> {
    console.log('📊 [DashboardService] Loading comprehensive dashboard data...');

    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const lastOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
    
    return forkJoin({
      portStats: this.portService.getPortStats().pipe(
        timeout(5000),
        tap(data => console.log('✅ Port stats:', data)),
        catchError(error => {
          console.error('❌ Error loading port stats:', error);
          return of(this.getDefaultPortStats());
        })
      ),
      terminalStats: this.terminalService.getTerminalStats().pipe(
        timeout(5000),
        tap(data => console.log('✅ Terminal stats:', data)),
        catchError(error => {
          console.error('❌ Error loading terminal stats:', error);
          return of(this.getDefaultTerminalStats());
        })
      ),
      vesselStats: this.vesselService.getVesselStats().pipe(
        timeout(5000),
        tap(data => console.log('✅ Vessel stats:', data)),
        catchError(error => {
          console.error('❌ Error loading vessel stats:', error);
          return of(this.getDefaultVesselStats());
        })
      ),
      agentStats: this.agentMaritimeService.getStatistics().pipe(
        timeout(5000),
        tap(data => console.log('✅ Agent stats:', data)),
        catchError(error => {
          console.error('❌ Error loading agent stats:', error);
          return of(this.getDefaultAgentStats());
        })
      ),
      cargoStats: this.cargoTypeService.getCargoTypeStats().pipe(
        timeout(5000),
        tap(data => console.log('✅ Cargo stats:', data)),
        catchError(error => {
          console.error('❌ Error loading cargo stats:', error);
          return of(this.getDefaultCargoStats());
        })
      ),
      activeVisites: this.visiteMaritimeService.searchVisitesMaritimes({
        statuts: [StatutVisiteMaritime.ACTIVEE],
      }).pipe(
        timeout(5000),
        tap(data => console.log('✅ Active visite stats:', data)),
        map(visites => ({
          active: visites.length,
          byStatus: this.calculateByStatus(visites),
          byType: this.calculateByType(visites)
        })),
        catchError(error => {
          console.error('❌ Error loading active visites:', error);
          return of({ active: 0, byStatus: {}, byType: {} });
        })
      ),
      monthVisites: this.visiteMaritimeService.searchVisitesMaritimes({
        etaDebut: firstOfMonth,
        etaFin: lastOfMonth,
      }).pipe(
        timeout(5000),
        tap(data => console.log('✅ Month visite stats:', data)),
        map(visites => ({
          thisMonth: visites.length,
          byStatus: this.calculateByStatus(visites),
          byType: this.calculateByType(visites)
        })),
        catchError(error => {
          console.error('❌ Error loading month visites:', error);
          return of({ thisMonth: 0, byStatus: {}, byType: {} });
        })
      )
    }).pipe(
      map(data => this.processDashboardData(data)),
      tap(data => console.log('✅ Processed dashboard stats:', data))
    );
  }

  private calculateByStatus(visites: VisiteMaritimeDto[]): any {
    return {
      prevue: visites.filter(v => v.statut === StatutVisiteMaritime.PREVUE).length,
      validee: visites.filter(v => v.statut === StatutVisiteMaritime.VALIDEE).length,
      activee: visites.filter(v => v.statut === StatutVisiteMaritime.ACTIVEE).length,
      cloturee: visites.filter(v => v.statut === StatutVisiteMaritime.CLOTUREE).length
    };
  }

  private calculateByType(visites: VisiteMaritimeDto[]): any {
    return {
      import: visites.filter(v => v.typeVisite === TypeVisite.IMPORT).length,
      export: visites.filter(v => v.typeVisite === TypeVisite.EXPORT).length
    };
  }

  generateQuickMetrics(stats: DashboardStats): QuickMetric[] {
    return [
      {
        id: 'ports',
        title: 'Ports',
        value: stats.totalPorts,
        subtitle: 'Ports gérés',
        icon: '🏗️',
        color: '#4A90C2',
        route: '/ports',
        trend: { value: 5.2, isPositive: true }
      },
      {
        id: 'terminals',
        title: 'Terminals',
        value: stats.totalTerminals,
        subtitle: 'Terminaux actifs',
        icon: '🏭',
        color: '#3182CE',
        route: '/terminals',
        trend: { value: 2.8, isPositive: true }
      },
      {
        id: 'vessels',
        title: 'Navires',
        value: stats.totalVessels,
        subtitle: 'Navires enregistrés',
        icon: '🚢',
        color: '#2C5282',
        route: '/vessels',
        trend: { value: 12.5, isPositive: true }
      },
      {
        id: 'agents',
        title: 'Maritime Agents',
        value: stats.totalAgentsMaritimes,
        subtitle: 'Agents actifs',
        icon: '👥',
        color: '#7BB3F0',
        route: '/agent-maritime',
        trend: { value: 1.2, isPositive: false }
      },
      {
        id: 'cargo',
        title: 'Cargo Types',
        value: stats.totalCargoTypes,
        subtitle: 'Types disponibles',
        icon: '📦',
        color: '#6366F1',
        route: '/cargo-types',
        trend: { value: 8.3, isPositive: true }
      },
      {
        id: 'visites',
        title: 'Visits actifs',
        value: stats.totalVisitesActives,
        subtitle: 'In progress',
        icon: '⚓',
        color: '#059669',
        route: '/visite-maritime',
        trend: { value: 15.7, isPositive: true }
      }
    ];
  }

  generateChartData(stats: DashboardStats): Observable<ChartData> {
    return forkJoin({
      visitesByStatut: this.getVisitesByStatut(),
      terminalActivity: this.getTerminalActivityData(),
      vesselsByCategory: this.getVesselsByCategory(),
      agentPerformance: this.getAgentPerformanceData()
    });
  }

  private getVisitesByStatut(): Observable<{label: string, value: number}[]> {
    return this.visiteMaritimeService.searchVisitesMaritimes().pipe(
      map(visites => {
        const byStatus = this.calculateByStatus(visites);
        return [
          {label: 'Prévue', value: byStatus.prevue},
          {label: 'Validée', value: byStatus.validee},
          {label: 'Activée', value: byStatus.activee},
          {label: 'Clôturée', value: byStatus.cloturee}
        ];
      })
    );
  }

  private getTerminalActivityData(): Observable<{name: string, utilization: number, color: string}[]> {
    return this.terminalService.getTerminalStats().pipe(
      map((stats: TerminalStats) => {
        const colors = ['#4A90C2', '#3182CE', '#7BB3F0'];
        return Object.entries(stats.terminalsByCargoType || {}).map(([type, count], index) => ({
          name: type,
          utilization: stats.utilizationRate || 0,
          color: colors[index % colors.length]
        }));
      })
    );
  }

  private getVesselsByCategory(): Observable<{label: string, value: number}[]> {
    return this.vesselService.getVesselStats().pipe(
      map(stats => {
        return Object.entries(stats.vesselsByCategory || {}).map(([label, value]) => ({label, value}));
      })
    );
  }

  private getAgentPerformanceData(): Observable<{name: string, value: number}[]> {
    return this.agentMaritimeService.getStatistics().pipe(
      map(stats => [
        {name: 'Actifs', value: stats.agentsActifs || 0},
        {name: 'Inactifs', value: stats.agentsInactifs || 0}
      ])
    );
  }

  generateRecentActivities(): Observable<ActivityItem[]> {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const today = now.toISOString().split('T')[0];

    return this.visiteMaritimeService.searchVisitesMaritimes({
      etaDebut: sevenDaysAgo,
      etaFin: today
    }).pipe(
      map(visites => 
        visites
          .sort((a, b) => new Date(b.dateEta || b.createdAt).getTime() - new Date(a.dateEta || a.createdAt).getTime())
          .slice(0, 6)
          .map(v => ({
            id: `visite-${v.id}`,
            type: 'visite' as const,
            title: `Visite ${v.numeroVisite || 'N/A'}`,
            description: `${v.navire?.nom || 'Navire inconnu'} - ${v.typeVisite} - Statut: ${v.statut}`,
            timestamp: new Date(v.dateEta || v.createdAt),
            status: this.getStatusFromStatut(v.statut),
            icon: '🚢',
            route: `/visite-maritime/${v.id}`
          }))
      ),
      catchError(error => {
        console.error('❌ Error loading recent activities:', error);
        return of([]);
      })
    );
  }

  private getStatusFromStatut(statut: StatutVisiteMaritime): 'success' | 'warning' | 'info' | 'error' {
    switch (statut) {
      case StatutVisiteMaritime.ACTIVEE:
        return 'success';
      case StatutVisiteMaritime.VALIDEE:
        return 'info';
      case StatutVisiteMaritime.PREVUE:
        return 'warning';
      case StatutVisiteMaritime.CLOTUREE:
        return 'error';
      default:
        return 'info';
    }
  }

  generateSystemAlerts(stats: DashboardStats): AlertItem[] {
    const alerts: AlertItem[] = [];
    const now = new Date();

    if (stats.terminalOccupancyRate > 90) {
      alerts.push({
        id: 'terminal-overload',
        title: 'Terminals overload',
        message: `Critical occupancy rate: ${stats.terminalOccupancyRate}%`,
        priority: 'critical',
        type: 'error',
        icon: '🚨',
        timestamp: now,
        dismissible: true,
        actionLabel: 'View terminals',
        actionRoute: '/terminals'
      });
    } else if (stats.terminalOccupancyRate > 80) {
      alerts.push({
        id: 'terminal-warning',
        title: 'Attention - Loaded terminals',
        message: `High occupancy rate: ${stats.terminalOccupancyRate}%`,
        priority: 'high',
        type: 'warning',
        icon: '⚠️',
        timestamp: now,
        dismissible: true,
        actionLabel: 'Monitor',
        actionRoute: '/terminals'
      });
    }

    if (stats.waitingVessels > 5) {
      alerts.push({
        id: 'vessels-waiting',
        title: 'Waiting ships',
        message: `${stats.waitingVessels} ships waiting for a dock`,
        priority: 'medium',
        type: 'warning',
        icon: '🚢',
        timestamp: new Date(now.getTime() - 30 * 60 * 1000),
        dismissible: true,
        actionLabel: 'Optimize',
        actionRoute: '/visite-maritime'
      });
    }

    if (stats.activeAgentsPercentage < 70) {
      alerts.push({
        id: 'agents-inactive',
        title: 'Inactive maritime agents',
        message: `Only ${stats.activeAgentsPercentage}% of agents are active`,
        priority: 'medium',
        type: 'info',
        icon: '👥',
        timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000),
        dismissible: true,
        actionLabel: 'Manage agents',
        actionRoute: '/agent-maritime'
      });
    }

    alerts.push({
      id: 'maintenance-scheduled',
      title: 'Scheduled maintenance',
      message: 'Dock Q03 unavailable tomorrow from 08h to 16h',
      priority: 'low',
      type: 'info',
      icon: '🔧',
      timestamp: new Date(now.getTime() - 4 * 60 * 60 * 1000),
      dismissible: true
    });

    return alerts;
  }

  private processDashboardData(data: any): DashboardStats {
    console.log('🔄 Processing comprehensive dashboard data:', data);

    const stats: DashboardStats = {
      totalPorts: data.portStats?.totalPorts || 0,
      totalTerminals: data.terminalStats?.totalTerminals || 0,
      totalVessels: data.vesselStats?.totalVessels || 0,
      totalAgentsMaritimes: data.agentStats?.totalAgents || 0,
      totalCargoTypes: data.cargoStats?.total || 0,
      totalVisitesActives: data.activeVisites?.active || 0,
      totalVisitesMonth: data.monthVisites?.thisMonth || 0,
      averageProcessingTime: 0,
      terminalOccupancyRate: 0,
      activeAgentsPercentage: 0,
      waitingVessels: 0,
      totalPortCapacity: 0,
      todayProcessedVessels: 0
    };

    stats.terminalOccupancyRate = this.calculateTerminalOccupancy(stats);
    stats.averageProcessingTime = this.calculateAverageProcessingTime(stats);
    stats.activeAgentsPercentage = this.calculateActiveAgentsPercentage(data.agentStats);
    stats.waitingVessels = this.calculateWaitingVessels(stats);
    stats.totalPortCapacity = stats.totalPorts * 15000;
    stats.todayProcessedVessels = data.monthVisites?.byStatus?.cloturee || 0;

    return stats;
  }

  private calculateTerminalOccupancy(stats: DashboardStats): number {
    const baseOccupancy = (stats.totalVessels / Math.max(1, stats.totalTerminals)) * 15;
    return Math.min(95, Math.max(60, baseOccupancy));
  }

  private calculateAverageProcessingTime(stats: DashboardStats): number {
    const baseTime = 12;
    const loadFactor = (stats.totalVessels / Math.max(1, stats.totalTerminals)) * 0.5;
    return Math.max(6, Math.min(18, baseTime + loadFactor));
  }

  private calculateActiveAgentsPercentage(agentStats: any): number {
    if (agentStats?.agentsActifs && agentStats?.totalAgents) {
      return Math.round((agentStats.agentsActifs / agentStats.totalAgents) * 100);
    }
    return 0;
  }

  private calculateWaitingVessels(stats: DashboardStats): number {
    return stats.terminalOccupancyRate > 80 ? 
      Math.floor((stats.terminalOccupancyRate - 80) / 5) : 0;
  }

  calculateKPIs(stats: DashboardStats): any {
    return {
      efficiency: {
        overall: Math.round((stats.todayProcessedVessels / Math.max(1, stats.totalVessels)) * 100),
        terminal: stats.terminalOccupancyRate,
        agent: stats.activeAgentsPercentage
      },
      capacity: {
        utilization: Math.round((stats.totalVessels / Math.max(1, stats.totalPortCapacity / 1000)) * 100),
        available: stats.totalPortCapacity - (stats.totalVessels * 1000),
        forecast: 'Stable'
      },
      performance: {
        avgProcessingTime: stats.averageProcessingTime,
        waitingTime: stats.waitingVessels * 2,
        throughput: stats.todayProcessedVessels
      }
    };
  }

  generateRecommendations(stats: DashboardStats): string[] {
    const recommendations: string[] = [];

    if (stats.terminalOccupancyRate > 85) {
      recommendations.push('Consider opening additional terminals');
    }

    if (stats.waitingVessels > 3) {
      recommendations.push('Optimize unloading slot planning');
    }

    if (stats.activeAgentsPercentage < 80) {
      recommendations.push('Review management of inactive maritime agents');
    }

    if (stats.averageProcessingTime > 15) {
      recommendations.push('Improve ship processing processes');
    }

    if (recommendations.length === 0) {
      recommendations.push('Excellent performance - Maintain current standards');
    }

    return recommendations;
  }

  formatNumber(value: number, type: 'currency' | 'percentage' | 'decimal' | 'integer' = 'integer'): string {
    switch (type) {
      case 'currency':
        return new Intl.NumberFormat('fr-FR', { 
          style: 'currency', 
          currency: 'MAD' 
        }).format(value);
      case 'percentage':
        return new Intl.NumberFormat('fr-FR', { 
          style: 'percent', 
          minimumFractionDigits: 1 
        }).format(value / 100);
      case 'decimal':
        return new Intl.NumberFormat('fr-FR', { 
          minimumFractionDigits: 1,
          maximumFractionDigits: 2 
        }).format(value);
      default:
        return new Intl.NumberFormat('fr-FR').format(value);
    }
  }

  generateExportData(stats: DashboardStats): any {
    return {
      generatedAt: new Date().toISOString(),
      period: 'current',
      summary: {
        totalPorts: stats.totalPorts,
        totalTerminals: stats.totalTerminals,
        totalVessels: stats.totalVessels,
        totalAgents: stats.totalAgentsMaritimes,
        activeVisites: stats.totalVisitesActives
      },
      performance: {
        terminalOccupancy: stats.terminalOccupancyRate,
        processingTime: stats.averageProcessingTime,
        agentActivity: stats.activeAgentsPercentage,
        efficiency: Math.round((stats.todayProcessedVessels / Math.max(1, stats.totalVessels)) * 100)
      },
      capacity: {
        total: stats.totalPortCapacity,
        utilization: Math.round((stats.totalVessels / Math.max(1, stats.totalPortCapacity / 1000)) * 100),
        available: stats.totalPortCapacity - (stats.totalVessels * 1000)
      }
    };
  }

  private getDefaultPortStats(): any {
    return {
      totalPorts: 0,
      activePorts: 0,
      totalQuais: 0,
      activeQuais: 0,
      totalParcs: 0,
      activeParcs: 0,
      portsByCountry: {},
      averageQuaisPerPort: 0,
      averageParcsPerQuai: 0,
      timestamp: new Date()
    };
  }

  private getDefaultTerminalStats(): any {
    return {
      totalTerminals: 0,
      activeTerminals: 0,
      terminalsByType: {},
      averageCapacity: 0,
      totalCapacity: 0,
      utilizationRate: 0
    };
  }

  private getDefaultVesselStats(): any {
    return {
      totalVessels: 0,
      vesselsByCategory: {},
      averageLength: 0,
      averageDraft: 0,
      vesselsRegisteredThisMonth: 0
    };
  }

  private getDefaultAgentStats(): any {
    return {
      totalAgents: 0,
      agentsActifs: 0,
      agentsInactifs: 0,
      averageVisitesPerAgent: 0,
      topPerformingAgents: []
    };
  }

  private getDefaultCargoStats(): any {
    return {
      total: 0,
      byCode: {}
    };
  }
}