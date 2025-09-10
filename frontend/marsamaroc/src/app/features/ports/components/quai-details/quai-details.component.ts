// src/app/features/ports/components/quai-details/quai-details.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { PortService } from '../../services/port.service';
import { QuaiService } from '../../services/quai.service';
import { AuthService } from '../../../../auth/services/auth.service';
import { Port } from '../../models/port.model';
import { Quai } from '../../models/quai.model';
import { Parc } from '../../models/parc.model';

@Component({
  selector: 'app-quai-details',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
   
  `,
  styleUrls: ['./quai-details.component.scss']
})
export class QuaiDetailsComponent implements OnInit, OnDestroy {
  
  quai: Quai | null = null;
  port: Port | null = null;
  parcs: Parc[] = [];
  portId: number = 0;
  quaiId: number = 0;
  loading = false;
  canEdit = false;
  canDelete = false;

  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private portService: PortService,
    private quaiService: QuaiService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.portId = +this.route.snapshot.paramMap.get('portId')!;
    this.quaiId = +this.route.snapshot.paramMap.get('quaiId')!;
    this.checkPermissions();
    this.loadQuaiDetails();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private checkPermissions(): void {
    console.log('🔍 === DEBUT VERIFICATION PERMISSIONS QUAI DETAILS ===');
    
    try {
      const currentUser = this.authService.getCurrentUser();
      console.log('Current user:', currentUser);
      
      if (currentUser) {
        let isOperator = false;
        let isAdministrator = false;
        let roleFound = false;
        
        // Méthode 1: Vérifier la propriété 'role' (string unique)
        if ((currentUser as any).role) {
          const userRole = (currentUser as any).role;
          console.log('Single role found:', userRole);
          isOperator = userRole === 'OPERATOR';
          isAdministrator = userRole === 'ADMINISTRATOR';
          roleFound = true;
        }
        
        // Méthode 2: Vérifier la propriété 'roles' (array)
        if (currentUser.roles && Array.isArray(currentUser.roles) && currentUser.roles.length > 0) {
          console.log('Roles array found:', currentUser.roles);
          isOperator = currentUser.roles.includes('OPERATOR');
          isAdministrator = currentUser.roles.includes('ADMINISTRATOR');
          roleFound = true;
        }
        
        console.log('Role detection results:', {
          roleFound,
          isOperator,
          isAdministrator
        });
        
        if (roleFound) {
          // LOGIQUE QUAI DETAILS :
          // ADMINISTRATOR : peut modifier et supprimer
          // OPERATOR : peut seulement consulter
          this.canEdit = isAdministrator || isOperator;
          this.canDelete = isAdministrator; // Seuls les admins peuvent supprimer
        } else {
          console.log('⚠️ Aucun rôle trouvé - essai des méthodes de fallback');
          this.setFallbackPermissions();
        }
        
      } else {
        console.log('⚠️ Pas d\'utilisateur - permissions par défaut');
        this.setFallbackPermissions();
      }
    } catch (error) {
      console.error('🔧 Erreur vérification permissions:', error);
      this.setFallbackPermissions();
    }
    
    console.log('📋 Permissions finales Quai Details:', {
      canEdit: this.canEdit,
      canDelete: this.canDelete
    });
    console.log('=== FIN VERIFICATION PERMISSIONS QUAI DETAILS ===');
  }

  /**
   * Permissions de fallback utilisant les méthodes du service d'authentification
   */
  private setFallbackPermissions(): void {
    console.log('🔧 Utilisation des méthodes de fallback du service auth');
    
    try {
      // Utiliser les méthodes du service d'authentification comme fallback
      const isAdmin = this.authService.isAdministrator();
      const isOp = this.authService.isOperator();
      
      console.log('Fallback permissions from AuthService:', {
        isAdministrator: isAdmin,
        isOperator: isOp
      });
      
      this.canEdit = isAdmin || isOp;
      this.canDelete = isAdmin;
      
      console.log('✅ Permissions de fallback appliquées');
      
    } catch (fallbackError) {
      console.error('❌ Erreur lors des permissions de fallback:', fallbackError);
      // En dernier recours, permissions temporaires pour développement
      this.canEdit = true;
      this.canDelete = true;
      console.log('🚨 Permissions temporaires de développement appliquées');
    }
  }

  private loadQuaiDetails(): void {
    this.loading = true;

    // Charger le quai
    this.quaiService.getQuaiById(this.quaiId).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (quai) => {
        this.quai = quai;
        this.loadPort();
        this.loadParcs();
      },
      error: (error) => {
        console.error('Erreur lors du chargement du quai:', error);
        this.loading = false;
      }
    });
  }

  private loadPort(): void {
    if (this.quai?.portId) {
      this.portService.getPortById(this.quai.portId).pipe(
        takeUntil(this.destroy$)
      ).subscribe({
        next: (port) => {
          this.port = port;
        },
        error: (error) => {
          console.error('Erreur lors du chargement du port:', error);
        }
      });
    }
  }

  private loadParcs(): void {
    this.quaiService.getParcsByQuaiId(this.quaiId).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (parcs) => {
        this.parcs = parcs;
        this.loading = false;
      },
      error: (error) => {
        console.error('Erreur lors du chargement des parcs:', error);
        this.loading = false;
      }
    });
  }

  // Actions
  deleteQuai(): void {
    if (!this.quai || !this.canDelete) return;

    if (confirm(`Êtes-vous sûr de vouloir supprimer le quai ${this.quai.designation} ?`)) {
      this.quaiService.deleteQuai(this.quai.id).subscribe({
        next: () => {
          this.router.navigate(['/ports', this.portId, 'quais']);
        },
        error: (error) => {
          console.error('Erreur lors de la suppression:', error);
          alert('Erreur lors de la suppression du quai');
        }
      });
    }
  }

  manageParcs(): void {
    this.router.navigate(['/quais', this.quaiId, 'parcs']);
  }

  navigateToPort(): void {
    if (this.port) {
      this.router.navigate(['/ports', this.port.id]);
    }
  }

  goBack(): void {
    this.router.navigate(['/ports', this.portId, 'quais']);
  }

  // Getters et calculs
  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('fr-FR');
  }

  getDaysSinceCreation(): number {
    if (!this.quai) return 0;
    const now = new Date();
    const created = new Date(this.quai.createdAt);
    const diffTime = Math.abs(now.getTime() - created.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }

  getUpdateCount(): number {
    if (!this.quai) return 0;
    return this.quai.updatedAt !== this.quai.createdAt ? 1 : 0;
  }

  getRecommendations(): any[] {
    const recommendations: any[] = [];

    if (this.parcs.length === 0) {
      recommendations.push({
        type: 'warning',
        icon: '📦',
        title: 'Aucun parc configuré',
        description: 'Ce quai n\'a pas de parcs de stockage. Créez au moins un parc pour commencer les opérations.'
      });
    }

    if (this.parcs.length > 0) {
      recommendations.push({
        type: 'success',
        icon: '✅',
        title: 'Quai opérationnel',
        description: `Ce quai dispose de ${this.parcs.length} parc(s). Il est prêt pour les opérations.`
      });
    }

    if (this.getDaysSinceCreation() > 30 && this.parcs.length === 0) {
      recommendations.push({
        type: 'danger',
        icon: '⚠️',
        title: 'Quai sous-utilisé',
        description: 'Ce quai existe depuis plus de 30 jours sans parcs. Envisagez de le configurer ou de le supprimer.'
      });
    }

    if (this.parcs.length > 10) {
      recommendations.push({
        type: 'info',
        icon: '💡',
        title: 'Optimisation possible',
        description: 'Ce quai a de nombreux parcs. Vérifiez si une réorganisation pourrait améliorer l\'efficacité.'
      });
    }

    return recommendations;
  }
}