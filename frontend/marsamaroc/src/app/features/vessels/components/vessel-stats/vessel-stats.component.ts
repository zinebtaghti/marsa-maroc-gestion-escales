// src/app/features/vessels/components/vessel-stats/vessel-stats.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil, timer } from 'rxjs';
import { VesselService } from '../../services/vessel.service';
import { VesselStats } from '../../models/vessel-stats.model';

interface ChartData {
  label: string;
  value: number;
  color: string;
  percentage: number;
}

@Component({
  selector: 'app-vessel-stats',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './vessel-stats.component.html',
  styleUrls: ['./vessel-stats.component.scss']
})
export class VesselStatsComponent implements OnInit, OnDestroy {
  vesselStats: VesselStats | null = null;
  loading = false;
  error: string | null = null;
  lastUpdated: Date | null = null;

  // Données pour les graphiques
  categoryChartData: ChartData[] = [];
  
  // Couleurs pour les catégories
  private categoryColors = {
    'SMALL': '#10b981',     // Vert
    'MEDIUM': '#f59e0b',    // Jaune
    'LARGE': '#ef4444',     // Rouge
    'EXTRA_LARGE': '#8b5cf6' // Violet
  };

  private categoryLabels = {
    'SMALL': 'Petits navires',
    'MEDIUM': 'Navires moyens', 
    'LARGE': 'Grands navires',
    'EXTRA_LARGE': 'Très grands navires'
  };

  private destroy$ = new Subject<void>();

  constructor(private vesselService: VesselService) {}

  ngOnInit(): void {
    this.loadStats();
    this.setupAutoRefresh();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadStats(): void {
    this.loading = true;
    this.error = null;

    this.vesselService.getVesselStats()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (stats) => {
          this.vesselStats = stats;
          this.processChartData();
          this.lastUpdated = new Date();
          this.loading = false;
        },
        error: (error) => {
          this.error = error.message;
          this.loading = false;
        }
      });
  }

  setupAutoRefresh(): void {
    // Actualisation automatique toutes les 5 minutes
    timer(0, 300000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        if (!this.loading) {
          this.loadStats();
        }
      });
  }

  processChartData(): void {
    if (!this.vesselStats?.vesselsByCategory) return;

    const total = this.vesselStats.totalVessels;
    this.categoryChartData = Object.entries(this.vesselStats.vesselsByCategory)
      .map(([category, count]) => ({
        label: this.categoryLabels[category as keyof typeof this.categoryLabels] || category,
        value: count,
        color: this.categoryColors[category as keyof typeof this.categoryColors] || '#64748b',
        percentage: total > 0 ? (count / total) * 100 : 0
      }))
      .sort((a, b) => b.value - a.value);
  }

  refreshStats(): void {
    this.loadStats();
  }

  // Méthodes utilitaires pour l'affichage
  getFormattedTimestamp(): string {
    if (!this.lastUpdated) return '';
    return this.lastUpdated.toLocaleString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  }

  // Données simulées pour les métriques additionnelles
  getAdditionalMetrics() {
    if (!this.vesselStats) return [];

    const total = this.vesselStats.totalVessels;
    
    return [
      {
        label: 'Navires actifs',
        value: Math.floor(total * 0.75),
        total: total,
        icon: '🟢',
        color: '#10b981'
      },
      {
        label: 'En maintenance',
        value: Math.floor(total * 0.15),
        total: total,
        icon: '🔧',
        color: '#f59e0b'
      },
      {
        label: 'Hors service',
        value: Math.floor(total * 0.1),
        total: total,
        icon: '🔴',
        color: '#ef4444'
      }
    ];
  }

  getTrendData() {
    // Données simulées pour les tendances (en production, viendraient d'une API)
    return [
      {
        period: 'Cette semaine',
        newVessels: 3,
        updatedVessels: 8,
        trend: 'up'
      },
      {
        period: 'Ce mois',
        newVessels: 12,
        updatedVessels: 24,
        trend: 'up'
      },
      {
        period: 'Cette année',
        newVessels: 89,
        updatedVessels: 156,
        trend: 'stable'
      }
    ];
  }

  getTopVesselsBySize() {
    // Données simulées pour les plus grands navires
    return [
      {
        name: 'MSC Gülsün',
        lloydNumber: 'LLOYD400001',
        length: 400,
        category: 'EXTRA_LARGE'
      },
      {
        name: 'Ever Ace',
        lloydNumber: 'LLOYD399002',
        length: 399.9,
        category: 'EXTRA_LARGE'
      },
      {
        name: 'HMM Algeciras',
        lloydNumber: 'LLOYD399003',
        length: 399.9,
        category: 'EXTRA_LARGE'
      },
      {
        name: 'MSC Mia',
        lloydNumber: 'LLOYD399004',
        length: 399.9,
        category: 'EXTRA_LARGE'
      },
      {
        name: 'OOCL Hong Kong',
        lloydNumber: 'LLOYD399005',
        length: 399.87,
        category: 'EXTRA_LARGE'
      }
    ];
  }

  getCompatibilityStats() {
    if (!this.vesselStats) return [];

    // Simulation de compatibilité avec différents ports
    const ports = [
      { name: 'Tanger Med', maxDraft: 18.0 },
      { name: 'Casablanca', maxDraft: 16.0 },
      { name: 'Mohammedia', maxDraft: 14.5 },
      { name: 'Agadir', maxDraft: 12.0 },
      { name: 'Safi', maxDraft: 11.0 }
    ];

    return ports.map(port => {
      // Simulation du pourcentage de navires compatibles
      const compatibilityRate = Math.max(60, Math.min(95, 100 - (18 - port.maxDraft) * 8));
      const compatibleCount = Math.floor((this.vesselStats!.totalVessels * compatibilityRate) / 100);
      
      return {
        ...port,
        compatibleVessels: compatibleCount,
        totalVessels: this.vesselStats!.totalVessels,
        compatibilityRate: compatibilityRate
      };
    });
  }

  // Méthodes pour le graphique en secteurs
  getStrokeArray(percentage: number): string {
    const circumference = 2 * Math.PI * 45; // rayon de 45
    const strokeLength = (percentage / 100) * circumference;
    return `${strokeLength} ${circumference}`;
  }

  getStrokeOffset(startPercentage: number): number {
    const circumference = 2 * Math.PI * 45;
    return circumference - (startPercentage / 100) * circumference;
  }

  getCumulativePercentage(index: number): number {
    return this.categoryChartData
      .slice(0, index)
      .reduce((sum, item) => sum + item.percentage, 0);
  }
}