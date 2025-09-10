// src/app/core/services/weather.service.ts - Géolocalisation HAUTE PRÉCISION
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

export interface WeatherData {
  temperature: number;
  feelsLike: number;
  humidity: number;
  pressure: number;
  windSpeed: number;
  windDirection: number;
  windGust?: number;
  visibility: number;
  description: string;
  icon: string;
  city: string;
  country: string;
  timestamp: Date;
  sunrise: Date;
  sunset: Date;
  uvIndex?: number;
  cloudiness: number;
  // Nouvelles propriétés pour la précision
  latitude: number;
  longitude: number;
  accuracy: number;
}

export interface WeatherForecast {
  date: Date;
  tempMin: number;
  tempMax: number;
  description: string;
  icon: string;
  windSpeed: number;
  humidity: number;
}

export interface LocationCoords {
  latitude: number;
  longitude: number;
  city?: string;
  country?: string;
  accuracy?: number;
  altitude?: number;
}

@Injectable({
  providedIn: 'root'
})
export class WeatherService {
  private readonly API_KEY = '02f47f5dd485ce9cc5cbd604f20820e3'; 
  private readonly BASE_URL = 'https://api.openweathermap.org/data/2.5';
  
  // Coordonnées de Casablanca par défaut (fallback)
  private readonly DEFAULT_LAT = 33.5731;
  private readonly DEFAULT_LON = -7.5898;
  
  private weatherData$ = new BehaviorSubject<WeatherData | null>(null);
  private isLoading$ = new BehaviorSubject<boolean>(false);
  private error$ = new BehaviorSubject<string | null>(null);
  private currentLocation$ = new BehaviorSubject<LocationCoords | null>(null);
  private isGpsLoading$ = new BehaviorSubject<boolean>(false);
  
  constructor(private http: HttpClient) {
    // Initialiser automatiquement la géolocalisation
    this.initializeLocation();
  }
  
  // Observables pour les composants
  getCurrentWeather(): Observable<WeatherData | null> {
    return this.weatherData$.asObservable();
  }
  
  getLoadingState(): Observable<boolean> {
    return this.isLoading$.asObservable();
  }
  
  getError(): Observable<string | null> {
    return this.error$.asObservable();
  }
  
  getCurrentLocation(): Observable<LocationCoords | null> {
    return this.currentLocation$.asObservable();
  }
  
  getGpsLoadingState(): Observable<boolean> {
    return this.isGpsLoading$.asObservable();
  }
  
  // ========== GÉOLOCALISATION HAUTE PRÉCISION ==========
  
  // Initialiser la géolocalisation automatiquement
  private initializeLocation(): void {
    console.log('🌍 Initialisation géolocalisation HAUTE PRÉCISION...');
    
    if (!navigator.geolocation) {
      console.warn('⚠️ Géolocalisation non supportée par ce navigateur');
      this.error$.next('Géolocalisation non supportée');
      this.useDefaultLocation();
      return;
    }

    // Vérifier les permissions d'abord
    this.checkGeolocationPermission();
  }
  
  // Vérifier les permissions de géolocalisation
  private async checkGeolocationPermission(): Promise<void> {
    try {
      if ('permissions' in navigator) {
        const permission = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
        console.log(`🔐 Permission géolocalisation: ${permission.state}`);
        
        if (permission.state === 'granted') {
          console.log('✅ Permission accordée - Demande de position haute précision');
          this.getHighPrecisionLocation();
        } else if (permission.state === 'prompt') {
          console.log('🤔 Permission en attente - Demande de position');
          this.getHighPrecisionLocation();
        } else {
          console.log('❌ Permission refusée');
          this.useDefaultLocation();
        }
      } else {
        // Navigateur sans API permissions
        this.getHighPrecisionLocation();
      }
    } catch (error) {
      console.warn('⚠️ Erreur vérification permissions:', error);
      this.getHighPrecisionLocation();
    }
  }
  
  // Obtenir la position GPS avec haute précision
  private getHighPrecisionLocation(): void {
    this.isGpsLoading$.next(true);
    this.error$.next(null);
    
    console.log('🎯 Demande géolocalisation HAUTE PRÉCISION...');
    
    // Configuration pour précision maximale
    const highAccuracyOptions: PositionOptions = {
      enableHighAccuracy: true,    // Précision maximale (GPS + réseau + accéléromètre)
      timeout: 30000,              // 30 secondes pour avoir le temps
      maximumAge: 0                // Pas de cache, position fraîche
    };
    
    // Première tentative : haute précision
    navigator.geolocation.getCurrentPosition(
      (position) => {
        console.log('✅ Position haute précision obtenue !');
        this.logPositionDetails(position);
        this.handleHighPrecisionSuccess(position);
      },
      (error) => {
        console.warn('⚠️ Échec haute précision, tentative précision standard...');
        this.tryStandardPrecision(error);
      },
      highAccuracyOptions
    );
  }
  
  // Fallback : précision standard si haute précision échoue
  private tryStandardPrecision(previousError: GeolocationPositionError): void {
    console.log('🔄 Tentative avec précision standard...');
    
    const standardOptions: PositionOptions = {
      enableHighAccuracy: false,   // Précision standard (plus rapide)
      timeout: 15000,              // 15 secondes
      maximumAge: 300000           // Cache 5 minutes acceptable
    };
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        console.log('✅ Position standard obtenue');
        this.logPositionDetails(position);
        this.handleLocationSuccess(position);
      },
      (error) => {
        console.error('❌ Échec géolocalisation complète');
        this.handleLocationError(error, previousError);
      },
      standardOptions
    );
  }
  
  // Succès géolocalisation haute précision
  private handleHighPrecisionSuccess(position: GeolocationPosition): void {
    const coords: LocationCoords = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
      altitude: position.coords.altitude || undefined
    };
    
    console.log(`🎯 GPS HAUTE PRÉCISION RÉUSSI !`);
    console.log(`📍 Position exacte: ${coords.latitude}, ${coords.longitude}`);
    console.log(`🎯 Précision: ${coords.accuracy} mètres`);
    
    // Toujours considérer comme position GPS réelle en haute précision
    this.reverseGeocodeHighPrecision(coords.latitude, coords.longitude, coords.accuracy!)
      .then((location) => {
        console.log(`🏙️ Ville haute précision: ${location.city}, ${location.country}`);
        this.currentLocation$.next(location);
        this.isGpsLoading$.next(false);
        
        // Charger la météo pour cette position exacte
        this.fetchCurrentWeather(location.latitude, location.longitude);
        
        console.log(`🌍 Météo GPS EXACTE chargée pour: ${location.city}`);
      })
      .catch((error) => {
        console.error('❌ Erreur reverse geocoding haute précision:', error);
        
        // Utiliser les coordonnées exactes même sans nom de ville
        coords.city = `Position exacte`;
        coords.country = 'MA';
        this.currentLocation$.next(coords);
        this.isGpsLoading$.next(false);
        this.fetchCurrentWeather(coords.latitude, coords.longitude);
      });
  }
  
  // Succès géolocalisation standard
  private handleLocationSuccess(position: GeolocationPosition): void {
    const coords: LocationCoords = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy
    };
    
    console.log(`📍 GPS STANDARD - Position: ${coords.latitude}, ${coords.longitude}`);
    console.log(`📏 Précision: ${coords.accuracy} mètres`);
    
    // Vérifier si c'est différent des coordonnées par défaut
    const isRealGPS = this.isRealGPSPosition(coords.latitude, coords.longitude);
    
    if (isRealGPS) {
      console.log('🎯 Position GPS réelle détectée !');
      
      this.reverseGeocode(coords.latitude, coords.longitude)
        .then((location) => {
          console.log(`🏙️ Ville trouvée: ${location.city}, ${location.country}`);
          location.accuracy = coords.accuracy;
          this.currentLocation$.next(location);
          this.isGpsLoading$.next(false);
          this.fetchCurrentWeather(location.latitude, location.longitude);
        })
        .catch((error) => {
          console.error('❌ Erreur reverse geocoding:', error);
          this.currentLocation$.next(coords);
          this.isGpsLoading$.next(false);
          this.fetchCurrentWeather(coords.latitude, coords.longitude);
        });
    } else {
      console.warn('⚠️ Position trop proche du défaut, utilisation fallback');
      this.useDefaultLocation();
    }
  }
  
  // Reverse geocoding haute précision
  private async reverseGeocodeHighPrecision(lat: number, lon: number, accuracy: number): Promise<LocationCoords> {
    try {
      console.log(`🔍 Reverse geocoding HAUTE PRÉCISION pour: ${lat}, ${lon} (±${accuracy}m)`);
      
      // Utiliser les coordonnées exactes pour l'API météo
      const url = `${this.BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${this.API_KEY}&units=metric&lang=fr`;
      
      const response = await this.http.get<any>(url).toPromise();
      
      console.log(`🏙️ API Response haute précision - Ville: ${response.name}, Pays: ${response.sys.country}`);
      
      return {
        latitude: lat,
        longitude: lon,
        city: response.name,
        country: response.sys.country,
        accuracy: accuracy
      };
    } catch (error) {
      console.error('❌ Erreur reverse geocoding haute précision:', error);
      throw error;
    }
  }
  
  // Logger les détails de position
  private logPositionDetails(position: GeolocationPosition): void {
    console.log('📊 === DÉTAILS POSITION GPS ===');
    console.log(`📍 Latitude: ${position.coords.latitude}`);
    console.log(`📍 Longitude: ${position.coords.longitude}`);
    console.log(`🎯 Précision: ${position.coords.accuracy} mètres`);
    console.log(`⛰️ Altitude: ${position.coords.altitude || 'Non disponible'}`);
    console.log(`📏 Précision altitude: ${position.coords.altitudeAccuracy || 'Non disponible'}`);
    console.log(`🧭 Cap: ${position.coords.heading || 'Non disponible'}`);
    console.log(`⚡ Vitesse: ${position.coords.speed || 'Non disponible'}`);
    console.log(`⏰ Timestamp: ${new Date(position.timestamp)}`);
    console.log('================================');
  }
  
  // Vérifier si la position GPS est réelle
  private isRealGPSPosition(lat: number, lon: number): boolean {
    const threshold = 0.001; // Précision de ~100 mètres
    
    const latDiff = Math.abs(lat - this.DEFAULT_LAT);
    const lonDiff = Math.abs(lon - this.DEFAULT_LON);
    
    console.log(`🔍 Vérification GPS PRÉCISE - Différence lat: ${latDiff}, lon: ${lonDiff}`);
    
    return latDiff > threshold || lonDiff > threshold;
  }
  
  // Gestion d'erreur améliorée
  private handleLocationError(error: GeolocationPositionError, previousError?: GeolocationPositionError): void {
    this.isGpsLoading$.next(false);
    
    let errorMessage = '';
    
    switch (error.code) {
      case error.PERMISSION_DENIED:
        errorMessage = 'Permission géolocalisation refusée';
        console.warn('⚠️ Permission géolocalisation refusée par l\'utilisateur');
        break;
      case error.POSITION_UNAVAILABLE:
        errorMessage = 'Position GPS indisponible (signaux satellites insuffisants)';
        console.warn('⚠️ Position GPS indisponible');
        break;
      case error.TIMEOUT:
        errorMessage = 'Timeout géolocalisation (30 secondes dépassées)';
        console.warn('⚠️ Timeout géolocalisation haute précision');
        break;
      default:
        errorMessage = 'Erreur géolocalisation inconnue';
        console.warn('⚠️ Erreur géolocalisation inconnue');
        break;
    }
    
    if (previousError) {
      console.log(`❌ Échec complet après 2 tentatives: ${errorMessage}`);
    }
    
    this.error$.next(errorMessage);
    this.useDefaultLocation();
  }
  
  // Utiliser la position par défaut
  private useDefaultLocation(): void {
    const defaultLocation: LocationCoords = {
      latitude: this.DEFAULT_LAT,
      longitude: this.DEFAULT_LON,
      city: 'Casablanca',
      country: 'MA',
      accuracy: 9999 // Marquer comme position par défaut
    };
    
    console.log('🏠 Utilisation position par défaut: Casablanca');
    console.log(`📍 Coordonnées par défaut: ${this.DEFAULT_LAT}, ${this.DEFAULT_LON}`);
    
    this.currentLocation$.next(defaultLocation);
    this.fetchCurrentWeather(this.DEFAULT_LAT, this.DEFAULT_LON);
  }
  
  // Force la mise à jour de la position avec haute précision
  refreshLocation(): void {
    console.log('🔄 REFRESH HAUTE PRÉCISION - Nouvelle demande géolocalisation...');
    this.getHighPrecisionLocation();
  }
  
  // Reverse geocoding standard
  private async reverseGeocode(lat: number, lon: number): Promise<LocationCoords> {
    try {
      console.log(`🔍 Reverse geocoding pour: ${lat}, ${lon}`);
      const url = `${this.BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${this.API_KEY}&units=metric&lang=fr`;
      
      const response = await this.http.get<any>(url).toPromise();
      
      console.log(`🏙️ API Response - Ville: ${response.name}, Pays: ${response.sys.country}`);
      
      return {
        latitude: lat,
        longitude: lon,
        city: response.name,
        country: response.sys.country
      };
    } catch (error) {
      console.error('❌ Erreur reverse geocoding:', error);
      throw error;
    }
  }
  
  // ========== MÉTÉO ==========
  
  // Récupérer la météo actuelle
  fetchCurrentWeather(lat?: number, lon?: number): void {
    const currentCoords = this.currentLocation$.value;
    const latitude = lat || currentCoords?.latitude || this.DEFAULT_LAT;
    const longitude = lon || currentCoords?.longitude || this.DEFAULT_LON;
    
    console.log(`🌤️ Chargement météo PRÉCISE pour: ${latitude}, ${longitude}`);
    if (currentCoords?.accuracy) {
      console.log(`🎯 Précision position: ${currentCoords.accuracy} mètres`);
    }
    
    this.isLoading$.next(true);
    this.error$.next(null);
    
    const url = `${this.BASE_URL}/weather?lat=${latitude}&lon=${longitude}&appid=${this.API_KEY}&units=metric&lang=fr`;
    
    this.http.get<any>(url).pipe(
      map(response => this.mapWeatherResponse(response, latitude, longitude)),
      catchError(error => {
        console.error('❌ Erreur API météo:', error);
        let errorMessage = 'Impossible de récupérer les données météo';
        
        if (error.status === 401) {
          errorMessage = 'Clé API météo invalide';
        } else if (error.status === 429) {
          errorMessage = 'Limite d\'appels API atteinte';
        } else if (error.status === 0) {
          errorMessage = 'Problème de connexion réseau';
        }
        
        this.error$.next(errorMessage);
        this.isLoading$.next(false);
        return throwError(() => new Error(errorMessage));
      })
    ).subscribe({
      next: (weather) => {
        this.weatherData$.next(weather);
        this.isLoading$.next(false);
        this.error$.next(null);
        
        console.log(`✅ Météo PRÉCISE chargée: ${weather.city}, ${weather.temperature}°C`);
        console.log(`📍 Position exacte: ${weather.latitude}, ${weather.longitude}`);
      },
      error: (error) => {
        console.error('❌ Erreur lors de la récupération météo:', error);
        this.isLoading$.next(false);
      }
    });
  }
  
  // Récupérer les prévisions sur 5 jours
  getForecast(lat?: number, lon?: number): Observable<WeatherForecast[]> {
    const currentCoords = this.currentLocation$.value;
    const latitude = lat || currentCoords?.latitude || this.DEFAULT_LAT;
    const longitude = lon || currentCoords?.longitude || this.DEFAULT_LON;
    
    const url = `${this.BASE_URL}/forecast?lat=${latitude}&lon=${longitude}&appid=${this.API_KEY}&units=metric&lang=fr`;
    
    return this.http.get<any>(url).pipe(
      map(response => this.mapForecastResponse(response)),
      catchError(error => {
        console.error('❌ Erreur API prévisions météo:', error);
        let errorMessage = 'Impossible de récupérer les prévisions';
        
        if (error.status === 401) {
          errorMessage = 'Clé API météo invalide';
        } else if (error.status === 429) {
          errorMessage = 'Limite d\'appels API atteinte';
        }
        
        return throwError(() => new Error(errorMessage));
      })
    );
  }
  
  // Force la mise à jour de la météo avec la position actuelle
  refreshWeatherForCurrentLocation(): void {
    const currentCoords = this.currentLocation$.value;
    
    if (currentCoords && this.isUsingGPS()) {
      console.log('🔄 Actualisation météo pour position GPS EXACTE...');
      this.fetchCurrentWeather(currentCoords.latitude, currentCoords.longitude);
    } else {
      console.log('🔄 Actualisation météo avec nouvelle géolocalisation HAUTE PRÉCISION...');
      this.refreshLocation();
    }
  }
  
  // ========== MÉTHODES UTILITAIRES ==========
  
  // Mapper la réponse API vers notre interface (avec coordonnées exactes)
  private mapWeatherResponse(response: any, lat: number, lon: number): WeatherData {
    const currentCoords = this.currentLocation$.value;
    
    return {
      temperature: Math.round(response.main.temp),
      feelsLike: Math.round(response.main.feels_like),
      humidity: response.main.humidity,
      pressure: response.main.pressure,
      windSpeed: Math.round((response.wind?.speed || 0) * 10) / 10,
      windDirection: response.wind?.deg || 0,
      windGust: response.wind?.gust ? Math.round(response.wind.gust * 10) / 10 : undefined,
      visibility: response.visibility ? Math.round(response.visibility / 100) / 10 : 0,
      description: response.weather[0].description,
      icon: response.weather[0].icon,
      city: response.name,
      country: response.sys.country,
      timestamp: new Date(),
      sunrise: new Date(response.sys.sunrise * 1000),
      sunset: new Date(response.sys.sunset * 1000),
      cloudiness: response.clouds.all,
      uvIndex: response.uvi,
      // Nouvelles propriétés
      latitude: lat,
      longitude: lon,
      accuracy: currentCoords?.accuracy || 9999
    };
  }
  
  // Mapper les prévisions
  private mapForecastResponse(response: any): WeatherForecast[] {
    const forecasts: WeatherForecast[] = [];
    const dailyData: { [date: string]: any[] } = {};
    
    response.list.forEach((item: any) => {
      const date = new Date(item.dt * 1000).toDateString();
      if (!dailyData[date]) {
        dailyData[date] = [];
      }
      dailyData[date].push(item);
    });
    
    Object.keys(dailyData).slice(0, 5).forEach(dateStr => {
      const dayData = dailyData[dateStr];
      const temps = dayData.map(d => d.main.temp);
      
      forecasts.push({
        date: new Date(dateStr),
        tempMin: Math.round(Math.min(...temps)),
        tempMax: Math.round(Math.max(...temps)),
        description: dayData[0].weather[0].description,
        icon: dayData[0].weather[0].icon,
        windSpeed: Math.round((dayData[0].wind?.speed || 0) * 10) / 10,
        humidity: dayData[0].main.humidity
      });
    });
    
    return forecasts;
  }
  
  // Obtenir l'icône météo
  getWeatherIconUrl(iconCode: string): string {
    return `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
  }
  
  // Obtenir la direction du vent en texte
  getWindDirection(degrees: number): string {
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
    const index = Math.round(degrees / 22.5) % 16;
    return directions[index];
  }
  
  // Obtenir les conditions maritimes
  getMaritimeConditions(weather: WeatherData): {
    seaState: string;
    warning: string;
    recommendation: string;
    color: string;
  } {
    const windSpeed = weather.windSpeed;
    const visibility = weather.visibility;
    
    let seaState = 'Calme';
    let warning = '';
    let recommendation = 'Conditions normales pour les opérations portuaires';
    let color = '#10B981';
    
    if (windSpeed > 25) {
      seaState = 'Très agitée';
      warning = 'Vent fort - Danger';
      recommendation = 'Manœuvres portuaires déconseillées';
      color = '#EF4444';
    } else if (windSpeed > 15) {
      seaState = 'Agitée';
      warning = 'Vent modéré à fort';
      recommendation = 'Prudence pour les manœuvres';
      color = '#F59E0B';
    } else if (windSpeed > 8) {
      seaState = 'Peu agitée';
      recommendation = 'Conditions acceptables';
      color = '#F59E0B';
    }
    
    if (visibility < 1) {
      warning += (warning ? ', ' : '') + 'Visibilité très réduite';
      recommendation = 'Navigation avec précaution extrême';
      color = '#EF4444';
    } else if (visibility < 3) {
      warning += (warning ? ', ' : '') + 'Visibilité réduite';
      if (color === '#10B981') color = '#F59E0B';
    }
    
    return { seaState, warning, recommendation, color };
  }
  
  // Obtenir le niveau de danger pour les opérations portuaires
  getDangerLevel(weather: WeatherData): 'low' | 'medium' | 'high' | 'critical' {
    const conditions = this.getMaritimeConditions(weather);
    
    if (weather.windSpeed > 25 || weather.visibility < 1) {
      return 'critical';
    } else if (weather.windSpeed > 15 || weather.visibility < 3) {
      return 'high';
    } else if (weather.windSpeed > 8 || weather.visibility < 5) {
      return 'medium';
    }
    return 'low';
  }
  
  // Convertir m/s en nœuds
  convertToKnots(meterPerSecond: number): number {
    return Math.round(meterPerSecond * 1.944 * 10) / 10;
  }
  
  // Obtenir l'échelle de Beaufort
  getBeaufortScale(windSpeed: number): { scale: number; description: string } {
    if (windSpeed < 0.3) return { scale: 0, description: 'Calme' };
    if (windSpeed < 1.6) return { scale: 1, description: 'Très légère brise' };
    if (windSpeed < 3.4) return { scale: 2, description: 'Légère brise' };
    if (windSpeed < 5.5) return { scale: 3, description: 'Petite brise' };
    if (windSpeed < 8.0) return { scale: 4, description: 'Jolie brise' };
    if (windSpeed < 10.8) return { scale: 5, description: 'Bonne brise' };
    if (windSpeed < 13.9) return { scale: 6, description: 'Vent frais' };
    if (windSpeed < 17.2) return { scale: 7, description: 'Grand frais' };
    if (windSpeed < 20.8) return { scale: 8, description: 'Coup de vent' };
    if (windSpeed < 24.5) return { scale: 9, description: 'Fort coup de vent' };
    if (windSpeed < 28.5) return { scale: 10, description: 'Tempête' };
    if (windSpeed < 32.7) return { scale: 11, description: 'Violente tempête' };
    return { scale: 12, description: 'Ouragan' };
  }
  
  // ========== INFORMATIONS DE DEBUG ==========
  
  // Obtenir les informations de localisation actuelles avec précision
  getLocationInfo(): string {
    const location = this.currentLocation$.value;
    if (!location) return 'Position inconnue';
    
    if (location.city && location.country) {
      const precisionText = location.accuracy ? ` (±${Math.round(location.accuracy)}m)` : '';
      return `${location.city}, ${location.country}${precisionText}`;
    }
    
    return `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`;
  }
  
  // Vérifier si on utilise la géolocalisation ou la position par défaut
  isUsingGPS(): boolean {
    const location = this.currentLocation$.value;
    if (!location) return false;
    
    // Si accuracy > 5000 mètres, c'est probablement la position par défaut
    if (location.accuracy && location.accuracy > 5000) return false;
    
    // Vérifier si les coordonnées sont différentes des coordonnées par défaut
    return this.isRealGPSPosition(location.latitude, location.longitude);
  }
  
  // Obtenir la précision actuelle
  getCurrentAccuracy(): number {
    const location = this.currentLocation$.value;
    return location?.accuracy || 9999;
  }
}