// src/app/features/dashboard/components/dashboard-chart/dashboard-chart.component.ts
import { Component, Input, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface ChartConfig {
  type: 'bar' | 'pie' | 'line' | 'horizontal-bar';
  title: string;
  data: any[];
  options?: any;
  colors?: string[];
  height?: number;
}

@Component({
  selector: 'app-dashboard-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="chart-wrapper" [style.height.px]="config.height || 280">
      <div class="chart-header" *ngIf="config.title">
        <h4 class="chart-title">{{ config.title }}</h4>
        <div class="chart-actions">
          <button class="chart-action-btn" (click)="toggleFullscreen()" title="Plein écran">
            📊
          </button>
          <button class="chart-action-btn" (click)="exportChart()" title="Exporter">
            💾
          </button>
        </div>
      </div>
      
      <div class="chart-content" [class.fullscreen]="isFullscreen">
        <!-- Bar Chart -->
        <div *ngIf="config.type === 'bar'" class="bar-chart">
          <div class="bars-container">
            <div class="bar-item" *ngFor="let item of config.data; let i = index">
              <div class="bar-column">
                <div 
                  class="bar-fill" 
                  [style.height.%]="getBarHeight(item.value)"
                  [style.background]="getBarColor(i)"
                  [title]="item.label + ': ' + item.value"
                ></div>
              </div>
              <div class="bar-label">{{ item.label }}</div>
              <div class="bar-value">{{ item.value }}</div>
            </div>
          </div>
        </div>

        <!-- Horizontal Bar Chart -->
        <div *ngIf="config.type === 'horizontal-bar'" class="horizontal-bar-chart">
          <div class="h-bar-item" *ngFor="let item of config.data; let i = index">
            <div class="h-bar-label">{{ item.label }}</div>
            <div class="h-bar-container">
              <div 
                class="h-bar-fill" 
                [style.width.%]="getBarPercentage(item.value)"
                [style.background]="getBarColor(i)"
              ></div>
              <span class="h-bar-value">{{ item.value }}{{ item.unit || '' }}</span>
            </div>
          </div>
        </div>

        <!-- Pie Chart -->
        <div *ngIf="config.type === 'pie'" class="pie-chart">
          <div class="pie-container">
            <div 
              class="pie-segment" 
              [style.background]="getPieGradient()"
            ></div>
            <div class="pie-center">
              <span class="pie-total">{{ getTotalValue() }}</span>
              <span class="pie-label">Total</span>
            </div>
          </div>
         <div class="pie-legend">
  <div 
    class="legend-item" 
    *ngFor="let item of config.data; let i = index"
    (click)="toggleSegment(i)"
    [class.hidden]="hiddenSegments.has(i)"
  >
    <span 
      class="legend-color" 
      [style.background]="getBarColor(i)"
    ></span>
    <span class="legend-text">{{ item.label }}</span>
    <span class="legend-value">{{ getPercentage(item.value) }}%</span>
  </div>
</div>
        </div>

        <!-- Line Chart -->
        <div *ngIf="config.type === 'line'" class="line-chart">
          <div class="line-container">
            <svg class="line-svg" viewBox="0 0 400 200">
              <polyline 
                [attr.points]="getLinePoints()" 
                fill="none" 
                stroke="#4A90C2" 
                stroke-width="3"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <g *ngFor="let point of getLineCoordinates(); let i = index">
                <circle 
                  [attr.cx]="point.x" 
                  [attr.cy]="point.y" 
                  r="4" 
                  fill="#4A90C2"
                  [title]="config.data[i].label + ': ' + config.data[i].value"
                />
              </g>
            </svg>
            <div class="line-labels">
              <span 
                class="line-label" 
                *ngFor="let item of config.data"
              >
                {{ item.label }}
              </span>
            </div>
          </div>
        </div>

        <!-- Chart Empty State -->
        <div *ngIf="!config.data || config.data.length === 0" class="chart-empty">
          <div class="empty-icon">📊</div>
          <div class="empty-text">Aucune donnée disponible</div>
        </div>
      </div>

      <!-- Loading Overlay -->
      <div *ngIf="isLoading" class="chart-loading">
        <div class="loading-spinner"></div>
        <span>Chargement...</span>
      </div>
    </div>
  `,
  styles: [`
    .chart-wrapper {
      background: linear-gradient(135deg, rgba(255, 255, 255, 0.95) 0%, rgba(255, 255, 255, 0.85) 100%);
      border-radius: 16px;
      padding: 20px;
      backdrop-filter: blur(15px);
      border: 1px solid rgba(255, 255, 255, 0.4);
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.08);
      position: relative;
      overflow: hidden;
      transition: all 0.3s ease;
    }

    .chart-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      padding-bottom: 12px;
      border-bottom: 1px solid rgba(156, 163, 175, 0.2);
    }

    .chart-title {
      font-size: 16px;
      font-weight: 700;
      color: #1A202C;
      margin: 0;
    }

    .chart-actions {
      display: flex;
      gap: 8px;
    }

    .chart-action-btn {
      background: rgba(74, 144, 194, 0.1);
      border: 1px solid rgba(74, 144, 194, 0.2);
      border-radius: 6px;
      padding: 6px 8px;
      cursor: pointer;
      font-size: 12px;
      transition: all 0.3s ease;
    }

    .chart-action-btn:hover {
      background: rgba(74, 144, 194, 0.2);
      transform: scale(1.05);
    }

    .chart-content {
      height: calc(100% - 60px);
      position: relative;
    }

    .chart-content.fullscreen {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 1000;
      background: rgba(255, 255, 255, 0.98);
      height: 100vh;
      border-radius: 0;
    }

    /* Bar Chart Styles */
    .bar-chart {
      height: 100%;
      display: flex;
      flex-direction: column;
    }

    .bars-container {
      flex: 1;
      display: flex;
      align-items: flex-end;
      justify-content: space-around;
      padding: 20px 0;
      border-bottom: 2px solid rgba(156, 163, 175, 0.2);
    }

    .bar-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      flex: 1;
      max-width: 80px;
    }

    .bar-column {
      height: 150px;
      width: 24px;
      position: relative;
      display: flex;
      align-items: flex-end;
    }

    .bar-fill {
      width: 100%;
      border-radius: 4px 4px 0 0;
      transition: all 0.3s ease;
      min-height: 4px;
      cursor: pointer;
    }

    .bar-fill:hover {
      transform: scaleY(1.05);
      filter: brightness(1.1);
    }

    .bar-label {
      font-size: 11px;
      font-weight: 600;
      color: #4A5568;
      margin-top: 8px;
      text-align: center;
    }

    .bar-value {
      font-size: 10px;
      color: #6B7280;
      margin-top: 2px;
      font-weight: 500;
    }

    /* Horizontal Bar Chart Styles */
    .horizontal-bar-chart {
      height: 100%;
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding: 20px 0;
    }

    .h-bar-item {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .h-bar-label {
      min-width: 100px;
      font-size: 12px;
      font-weight: 600;
      color: #1A202C;
    }

    .h-bar-container {
      flex: 1;
      height: 20px;
      background: rgba(156, 163, 175, 0.2);
      border-radius: 10px;
      position: relative;
      display: flex;
      align-items: center;
    }

    .h-bar-fill {
      height: 100%;
      border-radius: 10px;
      transition: width 0.8s ease;
      position: relative;
    }

    .h-bar-value {
      position: absolute;
      right: 8px;
      font-size: 11px;
      font-weight: 700;
      color: #1A202C;
    }

    /* Pie Chart Styles */
    .pie-chart {
      height: 100%;
      display: flex;
      align-items: center;
      gap: 20px;
    }

    .pie-container {
      width: 140px;
      height: 140px;
      position: relative;
      border-radius: 50%;
      overflow: hidden;
    }

    .pie-segment {
      width: 100%;
      height: 100%;
      border-radius: 50%;
    }

    .pie-center {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 70px;
      height: 70px;
      background: white;
      border-radius: 50%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    }

    .pie-total {
      font-size: 18px;
      font-weight: 800;
      color: #1A202C;
    }

    .pie-label {
      font-size: 10px;
      color: #6B7280;
      font-weight: 600;
    }

    .pie-legend {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .legend-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.3s ease;
    }

    .legend-item:hover {
      background: rgba(74, 144, 194, 0.05);
    }

    .legend-item.hidden {
      opacity: 0.5;
    }

    .legend-color {
      width: 12px;
      height: 12px;
      border-radius: 2px;
      flex-shrink: 0;
    }

    .legend-text {
      flex: 1;
      font-size: 12px;
      color: #4A5568;
      font-weight: 500;
    }

    .legend-value {
      font-size: 11px;
      font-weight: 700;
      color: #1A202C;
    }

    /* Line Chart Styles */
    .line-chart {
      height: 100%;
      display: flex;
      flex-direction: column;
    }

    .line-container {
      flex: 1;
      position: relative;
    }

    .line-svg {
      width: 100%;
      height: calc(100% - 30px);
    }

    .line-labels {
      display: flex;
      justify-content: space-between;
      padding: 0 20px;
      margin-top: 10px;
    }

    .line-label {
      font-size: 11px;
      color: #6B7280;
      font-weight: 500;
    }

    /* Empty State */
    .chart-empty {
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: #9CA3AF;
    }

    .empty-icon {
      font-size: 48px;
      margin-bottom: 16px;
      opacity: 0.6;
    }

    .empty-text {
      font-size: 16px;
      font-weight: 500;
    }

    /* Loading State */
    .chart-loading {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(255, 255, 255, 0.9);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      backdrop-filter: blur(4px);
    }

    .loading-spinner {
      width: 32px;
      height: 32px;
      border: 3px solid rgba(74, 144, 194, 0.2);
      border-top: 3px solid #4A90C2;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    /* Responsive */
    @media (max-width: 768px) {
      .chart-wrapper {
        padding: 16px;
      }

      .chart-header {
        flex-direction: column;
        gap: 12px;
        align-items: stretch;
      }

      .chart-title {
        text-align: center;
        font-size: 14px;
      }

      .chart-actions {
        justify-content: center;
      }

      .pie-chart {
        flex-direction: column;
        gap: 16px;
      }

      .pie-container {
        width: 120px;
        height: 120px;
      }

      .bars-container {
        padding: 15px 0;
      }

      .bar-column {
        height: 120px;
        width: 20px;
      }

      .bar-label {
        font-size: 10px;
      }

      .h-bar-label {
        min-width: 80px;
        font-size: 11px;
      }
    }
  `]
})
export class DashboardChartComponent implements OnInit, OnChanges {
  @Input() config!: ChartConfig;
  @Input() isLoading = false;

  isFullscreen = false;
  hiddenSegments = new Set<number>();

  private defaultColors = [
    '#4A90C2', '#3182CE', '#7BB3F0', '#2C5282', 
    '#6366F1', '#059669', '#F59E0B', '#EF4444'
  ];

  ngOnInit(): void {
    console.log('📊 Chart component initialized:', this.config);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['config'] && this.config) {
      this.validateConfig();
    }
  }

  private validateConfig(): void {
    if (!this.config.data || this.config.data.length === 0) {
      console.warn('⚠️ Chart config has no data');
      return;
    }

    // Validation spécifique par type
    switch (this.config.type) {
      case 'bar':
      case 'horizontal-bar':
        this.validateBarData();
        break;
      case 'pie':
        this.validatePieData();
        break;
      case 'line':
        this.validateLineData();
        break;
    }
  }

  private validateBarData(): void {
    const hasValidData = this.config.data.every(item => 
      item.hasOwnProperty('label') && item.hasOwnProperty('value')
    );
    if (!hasValidData) {
      console.error('❌ Bar chart data must have label and value properties');
    }
  }

  private validatePieData(): void {
    const hasValidData = this.config.data.every(item => 
      item.hasOwnProperty('label') && item.hasOwnProperty('value')
    );
    if (!hasValidData) {
      console.error('❌ Pie chart data must have label and value properties');
    }
  }

  private validateLineData(): void {
    const hasValidData = this.config.data.every(item => 
      item.hasOwnProperty('label') && item.hasOwnProperty('value')
    );
    if (!hasValidData) {
      console.error('❌ Line chart data must have label and value properties');
    }
  }

  getBarHeight(value: number): number {
    if (!this.config.data || this.config.data.length === 0) return 0;
    
    const maxValue = Math.max(...this.config.data.map(item => item.value));
    return maxValue > 0 ? (value / maxValue) * 100 : 0;
  }

  getBarPercentage(value: number): number {
    if (!this.config.data || this.config.data.length === 0) return 0;
    
    const maxValue = Math.max(...this.config.data.map(item => item.value));
    return maxValue > 0 ? (value / maxValue) * 100 : 0;
  }

  getBarColor(index: number): string {
    if (this.config.colors && this.config.colors[index]) {
      return this.config.colors[index];
    }
    return this.defaultColors[index % this.defaultColors.length];
  }

 getPieGradient(): string {
  if (!this.config.data || this.config.data.length === 0) {
    return 'conic-gradient(#E5E7EB 0% 100%)';
  }

  const total = this.getTotalValue(); // Récupère la somme totale des valeurs
  if (total === 0) return 'conic-gradient(#E5E7EB 0% 100%)';

  let currentPercentage = 0;
  const gradientStops: string[] = [];

  this.config.data.forEach((item, index) => {
    if (!this.hiddenSegments.has(index)) {
      const color = this.getBarColor(index);
      const valuePercentage = (item.value / total) * 100; // Convertit en pourcentage
      const startPercentage = currentPercentage;
      currentPercentage += valuePercentage;
      const endPercentage = currentPercentage;

      gradientStops.push(`${color} ${startPercentage}% ${endPercentage}%`);
    }
  });

  return `conic-gradient(${gradientStops.join(', ')})`;
}
getPercentage(value: number): number {
  const total = this.getTotalValue();
  return total > 0 ? Math.round((value / total) * 100) : 0;
}

  getTotalValue(): number {
    if (!this.config.data || this.config.data.length === 0) return 0;
    
    return this.config.data
      .filter((_, index) => !this.hiddenSegments.has(index))
      .reduce((sum, item) => sum + item.value, 0);
  }

  getLinePoints(): string {
    if (!this.config.data || this.config.data.length === 0) return '';
    
    const points = this.getLineCoordinates();
    return points.map(point => `${point.x},${point.y}`).join(' ');
  }

  getLineCoordinates(): { x: number; y: number }[] {
    if (!this.config.data || this.config.data.length === 0) return [];
    
    const maxValue = Math.max(...this.config.data.map(item => item.value));
    const minValue = Math.min(...this.config.data.map(item => item.value));
    const range = maxValue - minValue || 1;
    
    const width = 400;
    const height = 200;
    const padding = 20;
    
    return this.config.data.map((item, index) => ({
      x: padding + (index * (width - 2 * padding)) / (this.config.data.length - 1),
      y: height - padding - ((item.value - minValue) / range) * (height - 2 * padding)
    }));
  }

  toggleSegment(index: number): void {
    if (this.hiddenSegments.has(index)) {
      this.hiddenSegments.delete(index);
    } else {
      this.hiddenSegments.add(index);
    }
  }

  toggleFullscreen(): void {
    this.isFullscreen = !this.isFullscreen;
    
    if (this.isFullscreen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }

  exportChart(): void {
    console.log('📊 Exporting chart data:', this.config);
    
    // Simulation d'export - dans un vrai projet, vous pourriez utiliser une librairie comme jsPDF
    const exportData = {
      title: this.config.title,
      type: this.config.type,
      data: this.config.data,
      generatedAt: new Date().toISOString()
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `chart-${this.config.title?.replace(/\s+/g, '-').toLowerCase() || 'data'}-${Date.now()}.json`;
    link.click();
    
    URL.revokeObjectURL(url);
  }

  // Méthodes utilitaires pour les templates
  trackByIndex(index: number): number {
    return index;
  }

  trackByLabel(index: number, item: any): string {
    return item.label || index;
  }
}