import { Component, OnInit, OnDestroy, AfterViewInit, ChangeDetectorRef, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { Subject, interval, of, timer, BehaviorSubject } from 'rxjs';
import { takeUntil, finalize, tap, distinctUntilChanged, debounceTime } from 'rxjs/operators';
import { AuthService } from '../../auth/services/auth.service';
import { TerminalStats } from '../terminals/models/terminal.model';
import { 
  DashboardStats, 
  QuickMetric, 
  ChartData,
  ActivityItem,
  AlertItem,
  DashboardService
} from './services/dashboard.service';
import { DashboardChartComponent, ChartConfig } from './components/dashboard-chart/dashboard-chart.component';

interface DashboardState {
  isLoading: boolean;
  hasError: boolean;
  showContent: boolean;
  errorMessage: string;
  loadingStep: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, DashboardChartComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="dashboard-container">
      <div class="main-card">
        <div class="dashboard-header">
          <div class="header-left">
            <div class="dashboard-icon">
              <img 
                src="/assets/dashboard.png" 
                alt="Dashboard icon"
                class="dashboard-image"
                (error)="onImageError($event)"
              />
            </div>
            <div class="header-text">
              <h1 class="page-title">Dashboard</h1>
              <p class="page-description">Vue d’ensemble des opérations portuaires</p>
            </div>
          </div>
          <div class="header-actions">
            <div class="last-update">
              <span class="update-label">Last update:</span>
              <span class="update-time">{{ lastUpdate | date:'dd/MM/yyyy HH:mm' }}</span>
            </div>
            <button class="btn-refresh" (click)="refreshData()" [disabled]="state.isLoading">
              <span class="refresh-icon" [class.spinning]="state.isLoading">🔄</span>
              Refresh
            </button>
          </div>
        </div>

        <div class="debug-info" 
             style="background: #f8f9fa; padding: 15px; margin: 10px 0; border-radius: 8px; border-left: 4px solid #28a745;" 
             *ngIf="showDebug">
          <h4 style="color: #28a745; margin-bottom: 10px;">🔧 Dashboard Debug Info</h4>
          <div style="font-family: monospace; font-size: 12px;">
            <p><strong>State:</strong> {{ state | json }}</p>
            <p><strong>Dashboard Stats:</strong> {{ dashboardStats.totalPorts > 0 ? 'Loaded' : 'Empty' }}</p>
            <p><strong>Indicateurs rapides:</strong> {{ quickMetrics.length }} items</p>
            <p><strong>Chart Data:</strong> {{ chartData ? 'Loaded' : 'Not loaded' }}</p>
            <p><strong>Activities:</strong> {{ recentActivities.length }} items</p>
            <p><strong>Alerts:</strong> {{ alerts.length }} items</p>
            <p><strong>Has Valid Data:</strong> {{ hasValidData }}</p>
          </div>
          <div style="margin-top: 10px;">
            <button (click)="showDebug = false" 
                    style="background: #6c757d; color: white; border: none; padding: 5px 10px; border-radius: 4px; margin-right: 10px; cursor: pointer;">
              Hide Debug
            </button>
            <button (click)="runDiagnostic()" 
                    style="background: #007bff; color: white; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer;">
              Run Diagnostic
            </button>
          </div>
        </div>

        <div class="loading-container" *ngIf="state.isLoading && !state.showContent">
          <div class="loading-spinner"></div>
          <p>Loading dashboard data...</p>
          <small>{{ state.loadingStep }}</small>
        </div>

        <div class="error-container" *ngIf="state.hasError && !state.isLoading && !state.showContent">
          <div class="error-icon">⚠️</div>
          <h3>Loading Error</h3>
          <p>{{ state.errorMessage }}</p>
          <div class="error-actions">
            <button class="btn-retry" (click)="refreshData()">
              Retry
            </button>
            <button class="btn-debug" (click)="showDebug = true; cdr.detectChanges()">
              Show Debug
            </button>
            <button class="btn-fallback" (click)="loadFallbackData()">
              Default Data
            </button>
          </div>
        </div>

        <div class="dashboard-content" *ngIf="state.showContent || hasValidData">
          <div class="loading-indicator" *ngIf="state.isLoading" 
               style="background: #e3f2fd; padding: 10px; border-radius: 6px; margin-bottom: 20px; text-align: center;">
            <span>🔄 Refreshing... {{ state.loadingStep }}</span>
          </div>
          
          <div class="quick-metrics" *ngIf="quickMetrics.length > 0">
            <h3 style="margin-bottom: 20px; color: #1a202c;">Indicateurs rapides</h3>
            <div class="metrics-grid">
              <div 
                class="metric-card" 
                *ngFor="let metric of quickMetrics; trackBy: trackByMetricId" 
                [style.--card-color]="metric.color"
                (click)="navigateToModule(metric.route)"
              >
                <div class="metric-icon">{{ metric.icon }}</div>
                <div class="metric-content">
                  <div class="metric-value">{{ metric.value | number }}</div>
                  <div class="metric-title">{{ metric.title }}</div>
                  <div class="metric-subtitle">{{ metric.subtitle }}</div>
                  <div class="metric-trend" *ngIf="metric.trend">
                    <span 
                      class="trend-indicator" 
                      [class.positive]="metric.trend.isPositive"
                      [class.negative]="!metric.trend.isPositive"
                    >
                      {{ metric.trend.isPositive ? '↗' : '↘' }}
                      {{ metric.trend.value }}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="details-section" *ngIf="dashboardStats.totalPorts > 0">
            <div class="details-grid">
              <div class="activity-card">
                <div class="activity-header">
                  <h3>Activités Récentes</h3>
                  <button class="btn-view-all" routerLink="/visite-maritime/consulter">
                    View all
                  </button>
                </div>
                <div class="activity-list" *ngIf="recentActivities.length > 0">
                  <div 
                    class="activity-item" 
                    *ngFor="let activity of recentActivities; trackBy: trackByActivityId"
                    [class]="'status-' + activity.status"
                    (click)="navigateToModule(activity.route)"
                  >
                    <div class="activity-icon">{{ activity.icon }}</div>
                    <div class="activity-content">
                      <div class="activity-title">{{ activity.title }}</div>
                      <div class="activity-description">{{ activity.description }}</div>
                      <div class="activity-time">{{ activity.timestamp | date:'dd/MM HH:mm' }}</div>
                    </div>
                    <div class="activity-status" [class]="'status-' + activity.status"></div>
                  </div>
                </div>
                <div class="no-activities" *ngIf="recentActivities.length === 0">
                  <div style="text-align: center; padding: 40px; color: #6b7280;">
                    <div style="font-size: 48px; margin-bottom: 16px; opacity: 0.6;">📝</div>
                    <p>No recent activity</p>
                    <small>Activities will appear here when loaded</small>
                  </div>
                </div>
              </div>

              
            </div>
          </div>

          <div class="charts-section" *ngIf="chartData">
            <h3 style="margin-bottom: 20px; color: #1a202c;">Graphiques et Analyses</h3>
            <div class="charts-grid">
              <div class="chart-card">
                <div class="chart-header">
                 
                </div>
                <div class="chart-container">
                  <app-dashboard-chart [config]="visiteStatutConfig" [isLoading]="state.isLoading"></app-dashboard-chart>
                </div>
              </div>
              
              <div class="chart-card">
                <div class="chart-header">
                  
                </div>
                <div class="chart-container">
                  <app-dashboard-chart [config]="vesselCategoryConfig" [isLoading]="state.isLoading"></app-dashboard-chart>
                </div>
              </div>
              <div class="chart-card">
                <div class="chart-header">
                  
                </div>
                <div class="chart-container">
                  <app-dashboard-chart [config]="agentPerformanceConfig" [isLoading]="state.isLoading"></app-dashboard-chart>
                </div>
              </div>
            </div>
          </div>

          <div class="charts-placeholder" *ngIf="!chartData && state.showContent" 
               style="background: #f8f9fa; padding: 30px; text-align: center; border-radius: 8px; margin: 20px 0;">
            <div style="font-size: 48px; margin-bottom: 16px; opacity: 0.6;">📊</div>
            <p style="color: #6b7280; margin-bottom: 10px;">Charts loading...</p>
            <small style="color: #9ca3af;">Charts will display when data is available</small>
          </div>

         

          
        </div>

        <div class="emergency-actions" *ngIf="!state.isLoading && !state.hasError && !state.showContent && !hasValidData" 
             style="text-align: center; padding: 40px;">
          <h3>🚨 Display problem detected</h3>
          <p>Content is not displaying correctly.</p>
          <div style="margin: 20px 0;">
            <button (click)="emergencyFix()" 
                    style="background: #e53e3e; color: white; border: none; padding: 12px 24px; border-radius: 6px; cursor: pointer; margin: 10px;">
              🔧 Emergency Fix
            </button>
            <button (click)="showDebug = true; cdr.detectChanges()" 
                    style="background: #3182ce; color: white; border: none; padding: 12px 24px; border-radius: 6px; cursor: pointer; margin: 10px;">
              🔍 Show Debug
            </button>
            <button (click)="forceReload()" 
                    style="background: #9f7aea; color: white; border: none; padding: 12px 24px; border-radius: 6px; cursor: pointer; margin: 10px;">
              🔄 Force Reload
            </button>
          </div>
          <p style="color: #6b7280; font-size: 14px;">
            Current state: {{ statusMessage }}
          </p>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit, OnDestroy, AfterViewInit {
  private destroy$ = new Subject<void>();
  private stateSubject = new BehaviorSubject<DashboardState>({
    isLoading: true,
    hasError: false,
    showContent: false,
    errorMessage: '',
    loadingStep: 'Initialization...'
  });
  
  state$ = this.stateSubject.asObservable();
  state: DashboardState = this.stateSubject.value;
  
  lastUpdate = new Date();
  showDebug = false;
  
  dashboardStats: DashboardStats = {
    totalPorts: 0,
    totalTerminals: 0,
    totalVessels: 0,
    totalAgentsMaritimes: 0,
    totalCargoTypes: 0,
    totalVisitesActives: 0,
    totalVisitesMonth: 0,
    averageProcessingTime: 0,
    terminalOccupancyRate: 0,
    activeAgentsPercentage: 0,
    waitingVessels: 0,
    totalPortCapacity: 0,
    todayProcessedVessels: 0
  };
  
  quickMetrics: QuickMetric[] = [];
  chartData: ChartData | null = null;
  recentActivities: ActivityItem[] = [];
  alerts: AlertItem[] = [];
  kpis: any = null;
  recommendations: string[] = [];
  statusMessage: string = 'Initializing...';

  visiteStatutConfig!: ChartConfig;
  terminalOccupationConfig!: ChartConfig;
  vesselCategoryConfig!: ChartConfig;
  agentPerformanceConfig!: ChartConfig;

  constructor(
    private authService: AuthService,
    private dashboardService: DashboardService,
    private router: Router,
    public cdr: ChangeDetectorRef 
  ) {
    console.log('🏗️ Dashboard component initialized');
    this.state$.pipe(
      takeUntil(this.destroy$),
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
      debounceTime(50)
    ).subscribe(state => {
      this.state = state;
      this.cdr.detectChanges();
    });
  }

  get hasValidData(): boolean {
    return this.dashboardStats.totalPorts > 0 ||
           this.quickMetrics.length > 0 ||
           this.recentActivities.length > 0 ||
           this.alerts.length > 0 ||
           !!this.chartData;
  }

  private updateState(updates: Partial<DashboardState>): void {
    const currentState = this.stateSubject.value;
    const newState = { ...currentState, ...updates };
    this.stateSubject.next(newState);
    console.log('🔄 State updated:', updates);
  }

  ngOnInit(): void {
    console.log('🏗️ Dashboard ngOnInit started');
    this.loadDashboardData();
    
    interval(300000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        console.log('🔄 Auto-refresh triggered');
        this.refreshData();
      });
  }

  ngAfterViewInit(): void {
    console.log('🎨 Dashboard view initialized');
    timer(3000).pipe(takeUntil(this.destroy$)).subscribe(() => {
      if (!this.state.showContent && !this.state.isLoading && !this.hasValidData) {
        console.log('🚨 Emergency show content after view init timeout');
        this.emergencyFix();
      }
    });
  }

  ngOnDestroy(): void {
    console.log('💀 Dashboard component destroyed');
    this.destroy$.next();
    this.destroy$.complete();
  }

  refreshData(): void {
    console.log('🔄 Manual refresh triggered');
    this.resetStates();
    this.loadDashboardData();
  }

  private resetStates(): void {
    this.updateState({
      isLoading: true,
      hasError: false,
      errorMessage: '',
      showContent: false,
      loadingStep: 'Initialization...'
    });
  }

  private loadDashboardData(): void {
    console.log('📊 [DashboardComponent] Starting data load...');
    this.updateState({ loadingStep: 'Loading statistics...' });
    
    const timeoutTimer = timer(15000).pipe(
      tap(() => {
        if (this.state.isLoading) {
          console.warn('⏰ Loading timeout - forcing content display');
          this.updateState({ 
            showContent: true,
            loadingStep: 'Timeout - forced display'
          });
        }
      })
    ).subscribe();

    this.dashboardService.getDashboardData()
      .pipe(
        takeUntil(this.destroy$),
        tap(() => this.updateState({ loadingStep: 'Processing data...' })),
        finalize(() => {
          timeoutTimer.unsubscribe();
          console.log('🏁 Dashboard loading finalized');
        })
      )
      .subscribe({
        next: (stats) => {
          console.log('✅ [DashboardComponent] Dashboard stats loaded successfully:', stats);
          
          this.dashboardStats = stats;
          this.quickMetrics = this.dashboardService.generateQuickMetrics(stats);
          this.alerts = this.dashboardService.generateSystemAlerts(stats);
          this.kpis = this.dashboardService.calculateKPIs(stats);
          this.recommendations = this.dashboardService.generateRecommendations(stats);
          
          console.log('📈 Quick metrics generated:', this.quickMetrics.length, 'items');
          console.log('🚨 Alerts generated:', this.alerts.length, 'items');
          
          this.updateState({
            showContent: true,
            loadingStep: 'Loading charts...'
          });
          
          this.loadChartData();
          this.loadRecentActivities();
          
          timer(500).pipe(takeUntil(this.destroy$)).subscribe(() => {
            this.finalizeLoading();
          });
        },
        error: (error) => {
          console.error('❌ [DashboardComponent] Error loading dashboard data:', error);
          this.handleLoadingError('Unable to load data. Check your connection.', error);
        }
      });
  }

  private loadChartData(): void {
    console.log('📈 [DashboardComponent] Loading chart data...');
    
    this.dashboardService.generateChartData(this.dashboardStats)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (chartData) => {
          console.log('✅ [DashboardComponent] Chart data loaded:', chartData);
          this.chartData = chartData;
          this.initChartConfigs();
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('❌ [DashboardComponent] Error loading chart data:', error);
          this.chartData = null;
        }
      });
  }

  private loadRecentActivities(): void {
    this.dashboardService.generateRecentActivities()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (activities) => {
          console.log('✅ [DashboardComponent] Recent activities loaded:', activities.length);
          this.recentActivities = activities;
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('❌ [DashboardComponent] Error loading recent activities:', error);
          this.recentActivities = [];
        }
      });
  }

  private initChartConfigs(): void {
    if (!this.chartData) return;

    this.visiteStatutConfig = {
      type: 'pie',
      title: 'Visites par Statut',
      data: this.chartData.visitesByStatut.map(s => ({
        label: s.label,
        value: s.value
      })),
      colors: ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#6B7280'],
      height: 300
    };

    this.terminalOccupationConfig = {
      type: 'bar',
      title: 'Occupation des Terminaux',
      data: this.chartData.terminalActivity.map(t => ({
        label: t.name,
        value: t.utilization
      })),
      colors: this.chartData.terminalActivity.map(t => t.color),
      height: 300
    };

    this.vesselCategoryConfig = {
      type: 'pie',
      title: 'Navires par Catégorie',
      data: this.chartData.vesselsByCategory.map(c => ({
        label: c.label,
        value: c.value
      })),
      colors: ['#6366F1', '#059669', '#F59E0B'],
      height: 300
    };

    this.agentPerformanceConfig = {
      type: 'horizontal-bar',
      title: 'Performance des Agents',
      data: this.chartData.agentPerformance.map(a => ({
        label: a.name,
        value: a.value,
        unit: '%'
      })),
      colors: ['#4A90C2', '#3182CE', '#7BB3F0'],
      height: 300
    };
  }

  private finalizeLoading(): void {
    this.updateState({
      isLoading: false,
      showContent: true,
      loadingStep: 'Complete'
    });
    this.lastUpdate = new Date();
    this.statusMessage = 'Dashboard loaded successfully';
    console.log('✅ [DashboardComponent] Loading completed');
  }

  private handleLoadingError(message: string, error: any): void {
    this.updateState({
      isLoading: false,
      hasError: true,
      errorMessage: message,
      showContent: false
    });
    this.statusMessage = `Error: ${message}`;
    console.error('❌ [DashboardComponent] Error details:', error);
  }

  loadFallbackData(): void {
    console.log('🔄 [DashboardComponent] Loading fallback data');
    this.updateState({
      isLoading: false,
      hasError: false,
      showContent: true,
      loadingStep: 'Using fallback data'
    });
    this.dashboardStats = {
      totalPorts: 2,
      totalTerminals: 8,
      totalVessels: 15,
      totalAgentsMaritimes: 10,
      totalCargoTypes: 5,
      totalVisitesActives: 3,
      totalVisitesMonth: 25,
      averageProcessingTime: 12,
      terminalOccupancyRate: 75,
      activeAgentsPercentage: 80,
      waitingVessels: 2,
      totalPortCapacity: 30000,
      todayProcessedVessels: 5
    };
    this.quickMetrics = this.dashboardService.generateQuickMetrics(this.dashboardStats);
    this.alerts = this.dashboardService.generateSystemAlerts(this.dashboardStats);
    this.kpis = this.dashboardService.calculateKPIs(this.dashboardStats);
    this.recommendations = this.dashboardService.generateRecommendations(this.dashboardStats);
    this.statusMessage = 'Fallback data loaded';
    this.cdr.detectChanges();
  }

  navigateToModule(route?: string): void {
    if (route) {
      console.log('🚗 Navigating to:', route);
      this.router.navigate([route]);
    }
  }

  dismissAlert(id: string): void {
    console.log('🚫 Dismissing alert:', id);
    this.alerts = this.alerts.filter(alert => alert.id !== id);
    this.cdr.detectChanges();
  }

  onImageError(event: Event): void {
    console.warn('🖼️ Image load error, using fallback');
    (event.target as HTMLImageElement).src = '/assets/fallback.png';
  }

  runDiagnostic(): void {
    console.log('🔍 Running diagnostic...');
    const diagnostic = {
      timestamp: new Date(),
      state: this.state,
      hasStats: this.dashboardStats.totalPorts > 0,
      metricsCount: this.quickMetrics.length,
      activitiesCount: this.recentActivities.length,
      alertsCount: this.alerts.length,
      chartDataAvailable: !!this.chartData,
      userAuthenticated: this.authService.isLoggedIn() // Changed from isAuthenticated to isLoggedIn
    };
    console.log('📋 Diagnostic result:', diagnostic);
    this.statusMessage = 'Diagnostic complete. Check console for details.';
    this.cdr.detectChanges();
  }

  emergencyFix(): void {
    console.log('🚨 Attempting emergency fix');
    this.resetStates();
    this.loadFallbackData();
    this.statusMessage = 'Emergency fix applied';
  }

  forceReload(): void {
    console.log('🔄 Forcing full reload');
    this.resetStates();
    this.loadDashboardData();
    this.statusMessage = 'Force reload initiated';
  }

  trackByMetricId(index: number, metric: QuickMetric): string {
    return metric.id;
  }

  trackByActivityId(index: number, activity: ActivityItem): string {
    return activity.id;
  }

  trackByAlertId(index: number, alert: AlertItem): string {
    return alert.id;
  }
}