// src/app/shared/components/unauthorized/unauthorized.component.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-unauthorized',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="unauthorized-container">
      <div class="unauthorized-content">
        <div class="error-icon">🚫</div>
        <h1>Accès non autorisé</h1>
        <p>Vous n'avez pas les permissions nécessaires pour accéder à cette page.</p>
        
        <div class="actions">
          <button routerLink="/dashboard" class="btn btn-primary">
            <span>🏠</span>
            Retour au tableau de bord
          </button>
          
          <button routerLink="/profile" class="btn btn-secondary">
            <span>👤</span>
            Mon profil
          </button>
        </div>
        
        <div class="help-text">
          <p>Si vous pensez qu'il s'agit d'une erreur, contactez votre administrateur.</p>
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./unauthorized.component.scss']
})
export class UnauthorizedComponent { }