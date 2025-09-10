// src/app/features/vessels/components/vessel-detail/vessel-detail.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { VesselService } from '../../services/vessel.service';
import { AuthService } from '../../../../auth/services/auth.service';
import { VesselDto } from '../../models/vessel-dto.model';

@Component({
  selector: 'app-vessel-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './vessel-detail.component.html',
  styleUrls: ['./vessel-detail.component.scss']
})
export class VesselDetailComponent implements OnInit, OnDestroy {
  vessel: VesselDto | null = null;
  loading = false;
  error: string | null = null;
  vesselId: number;

  // Permissions
  canEdit = false;
  canDelete = false;

  private destroy$ = new Subject<void>();

  constructor(
    private vesselService: VesselService,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.vesselId = parseInt(this.route.snapshot.paramMap.get('id') || '0', 10);
  }

  ngOnInit(): void {
    this.checkPermissions();
    this.loadVessel();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  checkPermissions(): void {
    this.canEdit = this.authService.hasRole('OPERATOR');
    this.canDelete = this.authService.hasRole('OPERATOR');
  }

  loadVessel(): void {
    this.loading = true;
    this.error = null;

    this.vesselService.getVesselById(this.vesselId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (vessel) => {
          this.vessel = vessel;
          this.loading = false;
        },
        error: (error) => {
          this.error = error.message;
          this.loading = false;
        }
      });
  }

  navigateToEdit(): void {
    this.router.navigate(['/vessels', this.vesselId, 'edit']);
  }

  navigateToList(): void {
    this.router.navigate(['/vessels']);
  }

  confirmDelete(): void {
    if (!this.vessel) return;

    const confirmed = confirm(
      `Êtes-vous sûr de vouloir supprimer le navire "${this.vessel.name}" ?\n\n` +
      `Cette action est irréversible.`
    );

    if (confirmed) {
      this.deleteVessel();
    }
  }

  deleteVessel(): void {
    this.loading = true;

    this.vesselService.deleteVessel(this.vesselId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.router.navigate(['/vessels']);
        },
        error: (error) => {
          this.error = error.message;
          this.loading = false;
        }
      });
  }

  calculateSurface(): number {
    if (!this.vessel) return 0;
    return this.vessel.length * this.vessel.width;
  }

  getSizeCategory(): string {
    if (!this.vessel) return '';
    
    const length = this.vessel.length;
    if (length < 100) return 'Petit';
    if (length < 200) return 'Moyen';
    if (length < 300) return 'Grand';
    return 'Très Grand';
  }

  getSizeCategoryClass(): string {
    if (!this.vessel) return '';
    
    const length = this.vessel.length;
    if (length < 100) return 'size-small';
    if (length < 200) return 'size-medium';
    if (length < 300) return 'size-large';
    return 'size-extra-large';
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getCompatibilityStatus(portDraft: number): string {
    if (!this.vessel) return '';
    
    if (this.vessel.maxDraft <= portDraft) {
      return 'compatible';
    } else {
      return 'incompatible';
    }
  }

  // Données simulées pour la démonstration
  getPortCompatibility() {
    if (!this.vessel) return [];
    
    const ports = [
      { name: 'Casablanca', draft: 16.0 },
      { name: 'Tanger Med', draft: 18.0 },
      { name: 'Agadir', draft: 12.0 },
      { name: 'Mohammedia', draft: 14.5 },
      { name: 'Safi', draft: 11.0 }
    ];

    return ports.map(port => ({
      ...port,
      compatible: this.vessel!.maxDraft <= port.draft,
      status: this.getCompatibilityStatus(port.draft)
    }));
  }

  getRecentEscales() {
    // Données simulées - en production, cela viendrait d'un service
    return [
      {
        id: 1,
        portName: 'Casablanca',
        arrivalDate: '2024-12-15',
        departureDate: '2024-12-17',
        status: 'Terminée'
      },
      {
        id: 2,
        portName: 'Tanger Med',
        arrivalDate: '2024-12-10',
        departureDate: '2024-12-12',
        status: 'Terminée'
      },
      {
        id: 3,
        portName: 'Agadir',
        arrivalDate: '2024-12-05',
        departureDate: '2024-12-07',
        status: 'Terminée'
      }
    ];
  }

  getTechnicalSpecs() {
    if (!this.vessel) return [];

    return [
      {
        label: 'Ratio Longueur/Largeur',
        value: (this.vessel.length / this.vessel.width).toFixed(2),
        unit: ''
      },
      {
        label: 'Surface de pont',
        value: this.calculateSurface().toFixed(2),
        unit: 'm²'
      },
      {
        label: 'Coefficient de forme',
        value: (this.vessel.length * this.vessel.width * this.vessel.maxDraft * 0.7).toFixed(0),
        unit: 'm³'
      }
    ];
  }
}