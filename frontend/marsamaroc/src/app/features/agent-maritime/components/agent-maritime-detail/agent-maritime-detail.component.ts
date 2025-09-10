// src/app/features/agent-maritime/components/agent-maritime-detail/agent-maritime-detail.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { AgentMaritimeService, AgentMaritimeDto } from '../../services/agent-maritime.service';

@Component({
  selector: 'app-agent-maritime-detail',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './agent-maritime-detail.component.html',
  styleUrls: ['./agent-maritime-detail.component.scss']
})
export class AgentMaritimeDetailComponent implements OnInit, OnDestroy {
  agent: AgentMaritimeDto | null = null;
  isLoading = true;
  errorMessage: string | null = null;
  agentId: number | null = null;

  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private agentMaritimeService: AgentMaritimeService
  ) {}

  ngOnInit(): void {
    this.loadAgentFromRoute();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadAgentFromRoute(): void {
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.agentId = parseInt(id, 10);
        this.loadAgent(this.agentId);
      } else {
        this.errorMessage = 'ID de l\'agent maritime non valide';
        this.isLoading = false;
      }
    });
  }

  private loadAgent(id: number): void {
    this.isLoading = true;
    this.errorMessage = null;

    this.agentMaritimeService.getAgentMaritimeById(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (agent) => {
          console.log('Agent maritime chargé:', agent);
          this.agent = agent;
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Erreur lors du chargement de l\'agent:', error);
          if (error.status === 404) {
            this.errorMessage = 'Agent maritime non trouvé';
          } else {
            this.errorMessage = 'Erreur lors du chargement de l\'agent maritime';
          }
          this.isLoading = false;
        }
      });
  }

  // Actions
  navigateToEdit(): void {
    if (this.agentId) {
      this.router.navigate(['/agent-maritime', this.agentId, 'edit']);
    }
  }

  navigateToList(): void {
    this.router.navigate(['/agent-maritime/list']);
  }

  toggleAgentStatus(): void {
    if (!this.agent) return;

    const action = this.agent.actif ? 'désactiver' : 'activer';
    if (!confirm(`Êtes-vous sûr de vouloir ${action} cet agent maritime ?`)) {
      return;
    }

    const operation = this.agent.actif 
      ? this.agentMaritimeService.deactivateAgentMaritime(this.agent.id)
      : this.agentMaritimeService.activateAgentMaritime(this.agent.id);

    operation.pipe(takeUntil(this.destroy$)).subscribe({
      next: (updatedAgent) => {
        this.agent = updatedAgent;
        console.log('Statut de l\'agent mis à jour:', updatedAgent);
      },
      error: (error) => {
        console.error('Erreur lors de la modification du statut:', error);
        this.errorMessage = 'Erreur lors de la modification du statut';
      }
    });
  }

  deleteAgent(): void {
    if (!this.agent) return;

    if (!confirm(`Êtes-vous sûr de vouloir supprimer définitivement l'agent maritime "${this.agent.nom}" ?`)) {
      return;
    }

    this.agentMaritimeService.deleteAgentMaritime(this.agent.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          console.log('Agent supprimé avec succès');
          this.router.navigate(['/agent-maritime/list']);
        },
        error: (error) => {
          console.error('Erreur lors de la suppression:', error);
          this.errorMessage = 'Erreur lors de la suppression de l\'agent maritime';
        }
      });
  }

  refreshAgent(): void {
    if (this.agentId) {
      this.loadAgent(this.agentId);
    }
  }

  clearError(): void {
    this.errorMessage = null;
  }

  // Méthodes utilitaires
  getAgentDisplayName(): string {
    if (!this.agent) return '';
    return this.agentMaritimeService.getFullName(this.agent);
  }

  getAgentAddress(): string {
    if (!this.agent) return '';
    return this.agentMaritimeService.getAdresseComplete(this.agent);
  }

  hasContactInfo(): boolean {
    if (!this.agent) return false;
    return this.agentMaritimeService.hasContactInfo(this.agent);
  }

  isUsableForNewVisits(): boolean {
    if (!this.agent) return false;
    return this.agentMaritimeService.isUsableForNewVisits(this.agent);
  }

  formatDate(date: Date | string): string {
    if (!date) return '-';
    const d = new Date(date);
    return d.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  getStatusText(): string {
    return this.agent?.actif ? 'Actif' : 'Inactif';
  }

  getStatusColor(): string {
    return this.agent?.actif ? '#10B981' : '#EF4444';
  }

  getStatusIcon(): string {
    return this.agent?.actif ? '✅' : '❌';
  }

  getToggleActionText(): string {
    return this.agent?.actif ? 'Désactiver' : 'Activer';
  }

  getToggleActionIcon(): string {
    return this.agent?.actif ? '' : '';
  }

  // Getters pour les informations de contact
  get hasPhone(): boolean {
    return !!(this.agent?.telephone?.trim());
  }

  get hasEmail(): boolean {
    return !!(this.agent?.email?.trim());
  }

  get hasAddress(): boolean {
    return !!(this.agent?.adresse?.trim() || this.agent?.ville?.trim() || this.agent?.pays?.trim());
  }

  get createdByText(): string {
    return this.agent?.createdBy || 'Système';
  }

  get updatedByText(): string {
    return this.agent?.updatedBy || '-';
  }
}