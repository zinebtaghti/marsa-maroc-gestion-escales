import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { AuthService } from '../../auth/services/auth.service';
import { MicroserviceManagerService, ServiceHealth } from '../../core/services/microservice-manager.service';
import { WeatherService, WeatherData, WeatherForecast, LocationCoords } from '../../core/services/weather.service';
import { UserProfile, UserRole } from '../../auth/models/user-profile.model';
import { Subscription, forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { MICROSERVICES_CONFIG } from '../../core/config/microservices.config';
import { PortService } from '../ports/services/port.service';
import { TerminalService } from '../terminals/services/terminal.service';
import { VesselService } from '../vessels/services/vessel.service';
import { VisiteMaritimeService, StatutVisiteMaritime } from '../visite-maritime/services/visite-maritime.service';

interface RealStats {
  totalPorts: number;
  activePorts: number;
  totalTerminals: number;
  activeTerminals: number;
  totalVessels: number;
  visitesAujourdhui: number;
  visitesActives: number;
  visitesValidees: number;
  visitesEnCours: number;
  alertes: number;
}

interface ModuleInfo {
  id: string;
  title: string;
  icon: string;
  description: string;
  route: string;
  color: string;
  serviceKey: keyof typeof MICROSERVICES_CONFIG;
  stats: { total: number; active: number };
  isAvailable: boolean;
}

interface Notification {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  timestamp: Date;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  animations: [
    trigger('slideInOut', [
      state('in', style({ transform: 'translateX(0)', opacity: 1 })),
      transition('void => *', [
        style({ transform: 'translateX(100%)', opacity: 0 }),
        animate('300ms ease-out')
      ]),
      transition('* => void', [
        animate('300ms ease-out', style({ transform: 'translateX(100%)', opacity: 0 }))
      ])
    ])
  ]
})
export class HomeComponent implements OnInit, OnDestroy {
  activeSection: string = 'home';
  currentUser: UserProfile | null = null;
  isLoggedIn: boolean = false;

  realStats: RealStats = {
    totalPorts: 0,
    activePorts: 0,
    totalTerminals: 0,
    activeTerminals: 0,
    totalVessels: 0,
    visitesAujourdhui: 0,
    visitesActives: 0,
    visitesValidees: 0,
    visitesEnCours: 0,
    alertes: 0
  };

  isLoadingStats: boolean = false;
  statsError: string | null = null;
  servicesHealth: ServiceHealth[] = [];
  showQuickActions: boolean = false;
  notifications: Notification[] = [];
  private notificationIdCounter = 0;

  currentWeather: WeatherData | null = null;
  weatherForecast: WeatherForecast[] = [];
  isWeatherLoading: boolean = false;
  weatherError: string | null = null;
  showForecast: boolean = false;

  currentLocation: LocationCoords | null = null;
  isGpsLoading: boolean = false;
  isUsingGPS: boolean = false;
  locationPermissionDenied: boolean = false;

  quickActions = [
    {
      id: 'new-escale',
      title: 'Nouvelle Visite Maritime',
      icon: '⚓',
      description: 'Créer une nouvelle visite maritime',
      route: '/visite-maritime/new',
      roles: ['OPERATOR', 'ADMINISTRATOR'],
      serviceRequired: 'escale' as keyof typeof MICROSERVICES_CONFIG
    },
    {
      id: 'search-vessel',
      title: 'Rechercher Navire',
      icon: '🚢',
      description: 'Rechercher un navire par numéro LLOYD ou nom',
      route: '/vessels/search',
      roles: ['OPERATOR', 'ADMINISTRATOR'],
      serviceRequired: 'vessel' as keyof typeof MICROSERVICES_CONFIG
    },
    {
      id: 'search-terminal',
      title: 'Rechercher Terminal',
      icon: '🏭',
      description: 'Rechercher des terminaux',
      route: '/terminals/search',
      roles: ['OPERATOR', 'ADMINISTRATOR'],
      serviceRequired: 'terminal' as keyof typeof MICROSERVICES_CONFIG
    },
    {
      id: 'port-overview',
      title: 'Vue Port',
      icon: '🏗️',
      description: 'Aperçu complet de l\'état du port',
      route: '/ports-overview',
      roles: ['OPERATOR', 'ADMINISTRATOR'],
      serviceRequired: 'port' as keyof typeof MICROSERVICES_CONFIG
    },
    {
      id: 'daily-report',
      title: 'Rapport Journalier',
      icon: '📊',
      description: 'Voir les visites maritimes du jour',
      route: '/visite-maritime/daily',
      roles: ['OPERATOR', 'ADMINISTRATOR'],
      serviceRequired: 'escale' as keyof typeof MICROSERVICES_CONFIG
    }
  ];

  modules: ModuleInfo[] = [
    {
      id: 'ports',
      title: 'Ports',
      icon: '🏗️',
      description: 'Gestion des ports, quais et parcs',
      route: '/ports',
      color: '#3B82F6',
      serviceKey: 'port',
      stats: { total: 0, active: 0 },
      isAvailable: false
    },
    {
      id: 'vessels',
      title: 'Navires',
      icon: '🚢',
      description: 'Base de données des navires',
      route: '/vessels',
      color: '#10B981',
      serviceKey: 'vessel',
      stats: { total: 0, active: 0 },
      isAvailable: false
    },
    {
      id: 'terminals',
      title: 'Terminaux',
      icon: '🏭',
      description: 'Gestion des terminaux portuaires',
      route: '/terminals',
      color: '#F59E0B',
      serviceKey: 'terminal',
      stats: { total: 0, active: 0 },
      isAvailable: false
    },
    {
      id: 'visite-maritime',
      title: 'Visites Maritimes',
      icon: '⚓',
      description: 'Suivi des visites et opérations',
      route: '/visite-maritime',
      color: '#EF4444',
      serviceKey: 'escale',
      stats: { total: 0, active: 0 },
      isAvailable: false
    },
    {
      id: 'declarations',
      title: 'Déclarations',
      icon: '📦',
      description: 'Déclarations de marchandises',
      route: '/declarations',
      color: '#8B5CF6',
      serviceKey: 'escale',
      stats: { total: 0, active: 0 },
      isAvailable: false
    }
  ];

  private subscriptions = new Subscription();

  constructor(
    private router: Router,
    private authService: AuthService,
    private microserviceManager: MicroserviceManagerService,
    private weatherService: WeatherService,
    private portService: PortService,
    private terminalService: TerminalService,
    private vesselService: VesselService,
    private visiteMaritimeService: VisiteMaritimeService
  ) {}

  ngOnInit(): void {
    this.initializeScrollListener();
    this.checkAuthStatus();
    this.setupServiceMonitoring();
    this.loadRealStats();
    this.startRealTimeUpdates();
    this.setupKeyboardShortcuts();
    // Initialize weather only for OPERATOR role and not ADMINISTRATOR
    if (this.isOperator && !this.isAdministrator) {
      this.initializeWeatherWithGPS();
    }
    
    // Notification de bienvenue
    setTimeout(() => {
      this.showNotification('Interface chargée avec succès', 'success');
      if (this.isOperator && !this.isAdministrator && navigator.geolocation) {
        this.showNotification('Détection de votre position pour la météo locale...', 'info');
      }
    }, 1000);
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  private loadRealStats(): void {
    console.log('📊 Chargement des statistiques réelles...');
    this.isLoadingStats = true;
    this.statsError = null;

    const ports$ = this.portService.getPortStats().pipe(
      catchError(error => {
        console.warn('⚠️ Erreur service ports:', error);
        return of(null);
      })
    );

    const terminals$ = this.terminalService.getTerminalStats().pipe(
      catchError(error => {
        console.warn('⚠️ Erreur service terminals:', error);
        return of(null);
      })
    );

    const vessels$ = this.vesselService.getVesselStats().pipe(
      catchError(error => {
        console.warn('⚠️ Erreur service vessels:', error);
        return of(null);
      })
    );

    const visitesToday$ = this.getVisitesTodayStats().pipe(
      catchError(error => {
        console.warn('⚠️ Erreur visites du jour:', error);
        return of(null);
      })
    );

    const allStats$ = forkJoin({
      ports: ports$,
      terminals: terminals$,
      vessels: vessels$,
      visites: visitesToday$
    });

    const statsSub = allStats$.subscribe({
      next: (results) => {
        console.log('✅ Résultats statistiques:', results);
        this.updateRealStats(results);
        this.updateModuleStatsFromReal();
        this.isLoadingStats = false;
      },
      error: (error) => {
        console.error('❌ Erreur lors du chargement des statistiques:', error);
        this.statsError = 'Impossible de charger les statistiques';
        this.isLoadingStats = false;
        this.showNotification('Erreur lors du chargement des statistiques', 'warning');
      }
    });

    this.subscriptions.add(statsSub);
  }

  private getVisitesTodayStats() {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    const tomorrowStr = new Date(today.getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    return this.visiteMaritimeService.searchVisitesMaritimes({
      etaDebut: todayStr,
      etaFin: tomorrowStr
    }).pipe(
      map(visites => {
        const stats = {
          visitesAujourdhui: visites.length,
          visitesActives: visites.filter(v => v.statut === StatutVisiteMaritime.ACTIVEE).length,
          visitesValidees: visites.filter(v => v.statut === StatutVisiteMaritime.VALIDEE).length,
          visitesEnCours: visites.filter(v => 
            v.statut === StatutVisiteMaritime.ACTIVEE || 
            v.statut === StatutVisiteMaritime.VALIDEE
          ).length,
          alertes: this.calculateAlertes(visites)
        };
        console.log('📊 Stats visites du jour:', stats);
        return stats;
      })
    );
  }

  private calculateAlertes(visites: any[]): number {
    let alertes = 0;
    const now = new Date();

    visites.forEach(visite => {
      if (visite.statut === StatutVisiteMaritime.PREVUE) {
        const eta = new Date(visite.dateEta);
        if (eta < now) {
          alertes++;
        }
      }
      
      if (visite.statut === StatutVisiteMaritime.VALIDEE && !visite.dap) {
        alertes++;
      }

      if (visite.statut === StatutVisiteMaritime.ACTIVEE) {
        const eta = new Date(visite.dateEta);
        const hoursActive = (now.getTime() - eta.getTime()) / (1000 * 60 * 60);
        if (hoursActive > 24) {
          alertes++;
        }
      }
    });

    return alertes;
  }

  private updateRealStats(results: any): void {
    if (results.ports) {
      this.realStats.totalPorts = results.ports.totalPorts || 0;
      this.realStats.activePorts = results.ports.activePorts || results.ports.totalPorts || 0;
    }

    if (results.terminals) {
      this.realStats.totalTerminals = results.terminals.totalTerminals || 0;
      this.realStats.activeTerminals = results.terminals.activeTerminals || results.terminals.totalTerminals || 0;
    }

    if (results.vessels) {
      this.realStats.totalVessels = results.vessels.totalVessels || 0;
    }

    if (results.visites) {
      this.realStats.visitesAujourdhui = results.visites.visitesAujourdhui || 0;
      this.realStats.visitesActives = results.visites.visitesActives || 0;
      this.realStats.visitesValidees = results.visites.visitesValidees || 0;
      this.realStats.visitesEnCours = results.visites.visitesEnCours || 0;
      this.realStats.alertes = results.visites.alertes || 0;
    }

    console.log('📊 Statistiques réelles mises à jour:', this.realStats);
  }

  private updateModuleStatsFromReal(): void {
    const portsModule = this.modules.find(m => m.id === 'ports');
    if (portsModule) {
      portsModule.stats = {
        total: this.realStats.totalPorts,
        active: this.realStats.activePorts
      };
    }

    const vesselsModule = this.modules.find(m => m.id === 'vessels');
    if (vesselsModule) {
      vesselsModule.stats = {
        total: this.realStats.totalVessels,
        active: this.realStats.totalVessels
      };
    }

    const terminalsModule = this.modules.find(m => m.id === 'terminals');
    if (terminalsModule) {
      terminalsModule.stats = {
        total: this.realStats.totalTerminals,
        active: this.realStats.activeTerminals
      };
    }

    const visitesModule = this.modules.find(m => m.id === 'visite-maritime');
    if (visitesModule) {
      visitesModule.stats = {
        total: this.realStats.visitesAujourdhui,
        active: this.realStats.visitesEnCours
      };
    }

    const declarationsModule = this.modules.find(m => m.id === 'declarations');
    if (declarationsModule) {
      declarationsModule.stats = {
        total: this.realStats.visitesAujourdhui,
        active: this.realStats.visitesActives
      };
    }
  }

  refreshStats(): void {
    this.showNotification('Actualisation des statistiques...', 'info');
    this.loadRealStats();
  }

  getOperatorStats() {
    return {
      escalesTraitees: this.realStats.visitesAujourdhui,
      naviresEnCours: this.realStats.visitesEnCours,
      tauxReussite: this.calculateSuccessRate()
    };
  }

  public calculateSuccessRate(): number {
    if (this.realStats.visitesAujourdhui === 0) {
      return 100;
    }

    const visitesReussies = this.realStats.visitesActives + 
                           this.realStats.visitesValidees;
    const totalVisites = this.realStats.visitesAujourdhui;
    
    const penalite = this.realStats.alertes * 5;
    const tauxBase = Math.round((visitesReussies / totalVisites) * 100);
    
    return Math.max(0, Math.min(100, tauxBase - penalite));
  }

  get alertesCount(): number {
    return this.realStats.alertes;
  }

  private initializeWeatherWithGPS(): void {
    console.log('🌍 Initialisation météo avec géolocalisation...');
    
    // S'abonner aux données météo
    const weatherSub = this.weatherService.getCurrentWeather().subscribe(
      weather => {
        this.currentWeather = weather;
        if (weather) {
          this.weatherError = null;
          console.log(`✅ Météo mise à jour: ${weather.city}, ${weather.temperature}°C`);
        }
      }
    );
    this.subscriptions.add(weatherSub);

    // S'abonner à l'état de chargement météo
    const loadingSub = this.weatherService.getLoadingState().subscribe(
      isLoading => this.isWeatherLoading = isLoading
    );
    this.subscriptions.add(loadingSub);

    // S'abonner à l'état de chargement GPS
    const gpsLoadingSub = this.weatherService.getGpsLoadingState().subscribe(
      isLoading => this.isGpsLoading = isLoading
    );
    this.subscriptions.add(gpsLoadingSub);

    // S'abonner aux erreurs
    const errorSub = this.weatherService.getError().subscribe(
      error => {
        this.weatherError = error;
        if (error) {
          if (error.includes('refusé') || error.includes('Permission')) {
            this.locationPermissionDenied = true;
            this.showNotification('Géolocalisation refusée - Utilisation de Casablanca par défaut', 'warning');
          } else {
            this.showNotification(`Erreur météo: ${error}`, 'warning');
          }
        }
      }
    );
    this.subscriptions.add(errorSub);

    // S'abonner à la position actuelle
    const locationSub = this.weatherService.getCurrentLocation().subscribe(
      location => {
        this.currentLocation = location;
        this.isUsingGPS = this.weatherService.isUsingGPS();
        
        if (location) {
          const locationName = this.weatherService.getLocationInfo();
          console.log(`📍 Position actuelle: ${locationName}`);
          
          if (this.isUsingGPS) {
            this.showNotification(`Position GPS détectée: ${locationName}`, 'success');
          } else {
            this.showNotification(`Position par défaut: ${locationName}`, 'info');
          }
        }
      }
    );
    this.subscriptions.add(locationSub);

    // Actualiser automatiquement toutes les 15 minutes
    const weatherInterval = setInterval(() => {
      this.refreshWeatherAuto();
    }, 15 * 60 * 1000);

    this.subscriptions.add({
      unsubscribe: () => clearInterval(weatherInterval)
    } as any);
  }

  private refreshWeatherAuto(): void {
    console.log('🔄 Actualisation automatique de la météo...');
    this.weatherService.refreshWeatherForCurrentLocation();
  }

  refreshWeather(): void {
    console.log('🔄 Actualisation manuelle de la météo...');
    this.showNotification('Actualisation météo...', 'info');
    this.weatherService.refreshWeatherForCurrentLocation();
  }

  refreshLocation(): void {
    console.log('📍 Nouvelle demande de géolocalisation...');
    this.locationPermissionDenied = false;
    this.showNotification('Recherche de votre position...', 'info');
    this.weatherService.refreshLocation();
  }

  loadForecast(): void {
    if (this.weatherForecast.length === 0) {
      console.log('📈 Chargement des prévisions...');
      this.weatherService.getForecast().subscribe({
        next: (forecast) => {
          this.weatherForecast = forecast;
          this.showForecast = true;
          this.showNotification('Prévisions chargées', 'success');
          console.log(`✅ ${forecast.length} prévisions chargées`);
        },
        error: (error) => {
          console.error('Erreur prévisions météo:', error);
          this.showNotification('Impossible de charger les prévisions météo', 'warning');
        }
      });
    } else {
      this.showForecast = !this.showForecast;
    }
  }

  getWeatherIconUrl(iconCode: string): string {
    return this.weatherService.getWeatherIconUrl(iconCode);
  }

  getWindDirection(degrees: number): string {
    return this.weatherService.getWindDirection(degrees);
  }

  getMaritimeConditions() {
    if (!this.currentWeather) return null;
    return this.weatherService.getMaritimeConditions(this.currentWeather);
  }

  getBeaufortScale(): { scale: number; description: string } | null {
    if (!this.currentWeather) return null;
    return this.weatherService.getBeaufortScale(this.currentWeather.windSpeed);
  }

  convertToKnots(mps: number): number {
    return this.weatherService.convertToKnots(mps);
  }

  formatTime(date: Date): string {
    return date.toLocaleTimeString('fr-FR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  }

  formatForecastDate(date: Date): string {
    return date.toLocaleDateString('fr-FR', { 
      weekday: 'short', 
      day: 'numeric',
      month: 'short'
    });
  }

  getTemperatureClass(temp: number): string {
    if (temp >= 35) return 'temp-very-hot';
    if (temp >= 25) return 'temp-hot';
    if (temp >= 15) return 'temp-warm';
    if (temp >= 5) return 'temp-cool';
    return 'temp-cold';
  }

  getWindSpeedClass(speed: number): string {
    if (speed >= 25) return 'wind-strong';
    if (speed >= 15) return 'wind-moderate';
    if (speed >= 8) return 'wind-light';
    return 'wind-calm';
  }

  getDangerLevel(): 'low' | 'medium' | 'high' | 'critical' | null {
    if (!this.currentWeather) return null;
    return this.weatherService.getDangerLevel(this.currentWeather);
  }

  getLocationStatus(): string {
    if (this.isGpsLoading) return 'Localisation en cours...';
    if (this.locationPermissionDenied) return 'Permission refusée';
    return '';
  }

  getLocationIcon(): string {
    if (this.isGpsLoading) return '🔄';
    if (this.locationPermissionDenied) return '🚫';
    return '';
  }

  getLocationStatusClass(): string {
    if (this.isGpsLoading) return 'gps-loading';
    if (this.locationPermissionDenied) return 'gps-denied';
    if (this.isUsingGPS) return 'gps-active';
    return 'gps-default';
  }

  getLocationInfo(): string {
    return this.weatherService.getLocationInfo();
  }

  isGeolocationSupported(): boolean {
    return 'geolocation' in navigator;
  }

  requestLocationPermission(): void {
    if (!this.isGeolocationSupported()) {
      this.showNotification('Géolocalisation non supportée par votre navigateur', 'error');
      return;
    }

    this.showNotification('Demande d\'autorisation de géolocalisation...', 'info');
    this.refreshLocation();
  }

  @HostListener('window:scroll', ['$event'])
  onWindowScroll(): void {
    this.updateActiveSection();
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey) {
      this.handleKeyboardShortcut(event);
    }
  }

  private setupServiceMonitoring(): void {
    const servicesSub = this.microserviceManager.servicesHealth$.subscribe(
      services => {
        this.servicesHealth = services;
        this.updateModuleAvailability();
      }
    );
    this.subscriptions.add(servicesSub);
  }

  private updateModuleAvailability(): void {
    this.modules.forEach(module => {
      const serviceHealth = this.findServiceByKey(module.serviceKey);
      const isAvailable = serviceHealth?.status === 'UP';
      module.isAvailable = isAvailable;
    });
  }

  private findServiceByKey(serviceKey: keyof typeof MICROSERVICES_CONFIG): ServiceHealth | undefined {
    const serviceConfig = MICROSERVICES_CONFIG[serviceKey];
    if (!serviceConfig) {
      console.warn(`Configuration non trouvée pour le service: ${String(serviceKey)}`);
      return undefined;
    }
    
    const serviceName = serviceConfig.name;
    return this.servicesHealth.find(s => s.serviceName === serviceName);
  }

  private checkAuthStatus(): void {
    this.isLoggedIn = this.authService.isLoggedIn();
    
    if (this.isLoggedIn) {
      const userSub = this.authService.getCurrentUserProfile().subscribe({
        next: (user) => {
          this.currentUser = user;
          this.filterActionsBasedOnRole();
        },
        error: (error) => {
          console.error('Erreur lors du chargement du profil:', error);
          this.showNotification('Erreur de chargement du profil', 'error');
        }
      });
      this.subscriptions.add(userSub);
    }
  }

  private filterActionsBasedOnRole(): void {
    if (!this.currentUser?.roles) return;
    
    this.quickActions = this.quickActions.filter(action => {
      const hasRole = action.roles.some(role => this.currentUser!.roles.includes(role));
      return hasRole;
    });
  }

  public isServiceAvailable(serviceKey: string | keyof typeof MICROSERVICES_CONFIG): boolean {
    if (typeof serviceKey === 'string') {
      const module = this.modules.find(m => String(m.serviceKey) === serviceKey);
      if (module) {
        return this.findServiceByKey(module.serviceKey)?.status === 'UP';
      }
      
      const serviceHealth = this.servicesHealth.find(s => 
        s.serviceName.toLowerCase().includes(serviceKey.toLowerCase()) ||
        serviceKey.toLowerCase().includes(s.serviceName.toLowerCase())
      );
      return serviceHealth?.status === 'UP';
    } else {
      return this.findServiceByKey(serviceKey)?.status === 'UP';
    }
  }

  private startRealTimeUpdates(): void {
    const updateInterval = setInterval(() => {
      this.loadRealStats();
      this.cleanOldNotifications();
    }, 60000);

    this.subscriptions.add({
      unsubscribe: () => clearInterval(updateInterval)
    } as any);
  }

  navigateToModule(moduleId: string): void {
    const module = this.modules.find(m => m.id === moduleId);
    if (!module) {
      this.showNotification('Module non trouvé', 'error');
      return;
    }

    if (module.isAvailable) {
      this.showNotification(`Navigation vers ${module.title}...`, 'info');
      this.router.navigate([module.route]).catch(error => {
        this.handleNavigationError(error, module.title);
      });
    } else {
      this.showServiceUnavailableMessage(module.title);
    }
  }

  private showServiceUnavailableMessage(moduleName: string): void {
    this.showNotification(
      `Le service ${moduleName} n'est pas disponible actuellement`, 
      'warning'
    );
  }

  executeQuickAction(actionId: string): void {
    const action = this.quickActions.find(a => a.id === actionId);
    if (!action) {
      this.showNotification('Action non trouvée', 'error');
      return;
    }

    if (!this.isServiceAvailable(action.serviceRequired)) {
      this.showNotification(
        `Service requis pour ${action.title} indisponible`, 
        'warning'
      );
      return;
    }

    this.showNotification(`${action.title} en cours...`, 'info');
    
    setTimeout(() => {
      this.router.navigate([action.route]).then(() => {
        this.showNotification(`${action.title} - Navigation réussie`, 'success');
      }).catch(error => {
        this.handleNavigationError(error, action.title);
      });
    }, 1000);
  }

  navigateToProfile(): void {
    this.showNotification('Chargement du profil...', 'info');
    this.router.navigate(['/profile']).catch(error => {
      this.handleNavigationError(error, 'Profil utilisateur');
    });
  }

  logout(): void {
    this.showNotification('Déconnexion en cours...', 'info');
    setTimeout(() => {
      this.authService.logout();
      this.router.navigate(['/login']);
    }, 1000);
  }

  navigateToDashboard(): void {
    this.showNotification('Chargement du tableau de bord...', 'info');
    this.router.navigate(['/dashboard']).catch(error => {
      this.handleNavigationError(error, 'Dashboard');
    });
  }

  toggleQuickActions(): void {
    this.showQuickActions = !this.showQuickActions;
    const message = this.showQuickActions ? 'Actions rapides affichées' : 'Actions rapides masquées';
    this.showNotification(message, 'info');
  }

  get userDisplayName(): string {
    if (!this.currentUser) return 'Utilisateur';
    return `${this.currentUser.firstName || ''} ${this.currentUser.lastName || ''}`.trim() || this.currentUser.username;
  }

  get userRole(): string {
    if (this.isAdministrator) {
      return 'Administrateur';
    }
    
    if (this.isOperator) {
      return 'Opérateur';
    }
    
    return 'Utilisateur';
  }

  get userRoleColor(): string {
    if (this.isAdministrator) {
      return '#f59e0b';
    }
    
    if (this.isOperator) {
      return '#2563eb';
    }
    
    return '#6b7280';
  }

  getUserInitials(): string {
    if (!this.currentUser) return 'U';
    
    const firstName = this.currentUser.firstName || '';
    const lastName = this.currentUser.lastName || '';
    
    if (firstName && lastName) {
      return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
    }
    
    if (firstName) {
      return firstName.substring(0, 2).toUpperCase();
    }
    
    if (this.currentUser.username) {
      return this.currentUser.username.substring(0, 2).toUpperCase();
    }
    
    return 'U';
  }

  get operationalServices(): number {
    return this.servicesHealth.filter(s => s.status === 'UP').length;
  }

  get maintenanceServices(): number {
    return this.servicesHealth.filter(s => s.status === 'MAINTENANCE').length;
  }

  get offlineServices(): number {
    return this.servicesHealth.filter(s => s.status === 'DOWN').length;
  }

  getStatusColor(status: string): string {
    switch (status) {
      case 'UP': return '#10B981';
      case 'MAINTENANCE': return '#F59E0B';
      case 'DOWN': return '#EF4444';
      default: return '#6B7280';
    }
  }

  getStatusIcon(status: string): string {
    switch (status) {
      case 'UP': return '✅';
      case 'MAINTENANCE': return '🔧';
      case 'DOWN': return '❌';
      default: return '❓';
    }
  }

  scrollToSection(sectionId: string): void {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
      this.activeSection = sectionId;
    }
  }

  private updateActiveSection(): void {
    const sections = ['home'];
    const scrollPosition = window.scrollY + 200;

    for (const sectionId of sections) {
      const element = document.getElementById(sectionId);
      if (element) {
        const top = element.offsetTop;
        const bottom = top + element.offsetHeight;
        
        if (scrollPosition >= top && scrollPosition < bottom) {
          this.activeSection = sectionId;
          break;
        }
      }
    }
  }

  private initializeScrollListener(): void {
    setTimeout(() => {
      this.updateActiveSection();
    }, 100);
  }

  getSystemStatus(): 'healthy' | 'degraded' | 'offline' {
    const upServices = this.operationalServices;
    const totalServices = this.servicesHealth.length;
    
    if (totalServices === 0) return 'offline';
    if (upServices === totalServices) return 'healthy';
    if (upServices >= totalServices * 0.7) return 'degraded';
    return 'offline';
  }

  refreshServicesHealth(): void {
    this.showNotification('Actualisation des services...', 'info');
    this.microserviceManager.checkAllServicesHealth();
    
    setTimeout(() => {
      this.showNotification('Services actualisés', 'success');
    }, 1500);
  }

  handleNavigationError(error: any, moduleName: string): void {
    console.error(`Erreur de navigation vers ${moduleName}:`, error);
    this.showNotification(
      `Impossible d'accéder à ${moduleName}. Vérifiez votre connexion.`, 
      'error'
    );
  }

  showNotification(message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info'): void {
    const notification: Notification = {
      id: `notif_${++this.notificationIdCounter}`,
      message,
      type,
      timestamp: new Date()
    };

    this.notifications.push(notification);

    setTimeout(() => {
      this.removeNotification(notification.id);
    }, 4000);
  }

  removeNotification(id: string): void {
    this.notifications = this.notifications.filter(n => n.id !== id);
  }

  private cleanOldNotifications(): void {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    this.notifications = this.notifications.filter(n => n.timestamp > fiveMinutesAgo);
  }

  getNotificationIcon(type: string): string {
    switch (type) {
      case 'success': return '✅';
      case 'error': return '❌';
      case 'warning': return '⚠️';
      case 'info': return 'ℹ️';
      default: return 'ℹ️';
    }
  }

  getServiceTooltip(serviceKey: string | keyof typeof MICROSERVICES_CONFIG): string {
    const serviceKeyStr = String(serviceKey);
    const isAvailable = this.isServiceAvailable(serviceKeyStr);
    const module = this.modules.find(m => String(m.serviceKey) === serviceKeyStr);
    
    if (!module) return '';
    
    return isAvailable 
      ? `${module.description} - Disponible`
      : `${module.description} - Service indisponible`;
  }

  getActionTooltip(action: any): string {
    const isAvailable = this.isServiceAvailable(action.serviceRequired);
    return isAvailable 
      ? action.description
      : `${action.description} - Service requis indisponible`;
  }

  private setupKeyboardShortcuts(): void {
    // Les raccourcis sont gérés via @HostListener
  }

  private handleKeyboardShortcut(event: KeyboardEvent): void {
    const shortcuts: { [key: string]: () => void } = {
      '1': () => this.navigateToModule('ports'),
      '2': () => this.navigateToModule('vessels'),
      '3': () => this.navigateToModule('terminals'),
      '4': () => this.navigateToModule('visite-maritime'),
      '5': () => this.navigateToModule('declarations'),
      'd': () => this.navigateToDashboard(),
      'p': () => this.navigateToProfile(),
      'r': () => this.refreshServicesHealth(),
      's': () => this.refreshStats(),
      'q': () => this.toggleQuickActions()
    };

    // Add weather and GPS shortcuts only for non-admin users
    if (this.isOperator && !this.isAdministrator) {
      shortcuts['w'] = () => this.refreshWeather();
      shortcuts['l'] = () => this.refreshLocation();
    }

    if (shortcuts[event.key]) {
      event.preventDefault();
      shortcuts[event.key]();
    }
  }

  get isDataLoading(): boolean {
    return this.isLoadingStats || this.isWeatherLoading;
  }

  getStatsDescription(): string {
    if (this.isLoadingStats) {
      return 'Chargement des statistiques...';
    }
    
    if (this.statsError) {
      return 'Erreur lors du chargement des statistiques';
    }
    
    return `${this.realStats.visitesAujourdhui} visites aujourd'hui, ${this.realStats.visitesEnCours} en cours`;
  }

  get hasCriticalAlerts(): boolean {
    return this.realStats.alertes > 3;
  }

  getAlertsClass(): string {
    if (this.realStats.alertes === 0) return 'alerts-none';
    if (this.realStats.alertes <= 2) return 'alerts-low';
    if (this.realStats.alertes <= 5) return 'alerts-medium';
    return 'alerts-high';
  }

  formatNumber(num: number): string {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  }

  getServicesStatusMessage(): string {
    const total = this.servicesHealth.length;
    const up = this.operationalServices;
    const down = this.offlineServices;
    
    if (total === 0) {
      return 'Aucun service configuré';
    }
    
    if (down === 0) {
      return `Tous les services opérationnels (${up}/${total})`;
    }
    
    if (up === 0) {
      return `Tous les services hors ligne (${down}/${total})`;
    }
    
    return `${up} services opérationnels, ${down} hors ligne`;
  }

  getVisiteTypeIcon(count: number): string {
    if (count === 0) return '😴';
    if (count <= 3) return '🚢';
    if (count <= 6) return '⚓';
    return '🏗️';
  }

  getWorkloadIndicator(): { level: string; message: string; color: string } {
    const visites = this.realStats.visitesEnCours;
    const alertes = this.realStats.alertes;
    
    if (visites === 0) {
      return {
        level: 'Faible',
        message: 'Aucune visite en cours',
        color: '#10B981'
      };
    }
    
    if (visites <= 3 && alertes === 0) {
      return {
        level: 'Normal',
        message: 'Charge de travail normale',
        color: '#3B82F6'
      };
    }
    
    if (visites <= 6 && alertes <= 2) {
      return {
        level: 'Modéré',
        message: 'Charge de travail modérée',
        color: '#F59E0B'
      };
    }
    
    return {
      level: 'Élevé',
      message: 'Charge de travail élevée',
      color: '#EF4444'
    };
  }

  get isAdministrator(): boolean {
    return this.authService.isAdministrator();
  }

  get isOperator(): boolean {
    return this.authService.isOperator();
  }
}