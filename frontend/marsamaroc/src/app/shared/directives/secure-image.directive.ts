// secure-image.directive.ts
// Directive pour gérer les images avec authentification

import { Directive, ElementRef, Input, OnChanges, SimpleChanges, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { AuthService } from '../../auth/services/auth.service';

@Directive({
  selector: '[appSecureImage]',
  standalone: true
})
export class SecureImageDirective implements OnChanges, OnDestroy {
  @Input('appSecureImage') imageUrl: string = '';
  @Input() fallbackSrc: string = '';
  
  private subscription?: Subscription;

  constructor(
    private el: ElementRef<HTMLImageElement>,
    private http: HttpClient,
    private authService: AuthService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['imageUrl'] && this.imageUrl) {
      this.loadSecureImage();
    }
  }

  private loadSecureImage(): void {
    // Nettoyer l'abonnement précédent
    if (this.subscription) {
      this.subscription.unsubscribe();
    }

    console.log('🔐 Chargement sécurisé de l\'image:', this.imageUrl);

    // Si l'URL ne nécessite pas d'authentification, charger directement
    if (!this.imageUrl.includes('/profile/')) {
      this.el.nativeElement.src = this.imageUrl;
      return;
    }

    // Charger l'image avec les headers d'authentification
    this.subscription = this.http.get(this.imageUrl, {
      headers: this.authService.getAuthHeaders(),
      responseType: 'blob'
    }).subscribe({
      next: (blob) => {
        console.log('✅ Image chargée avec succès via HTTP client');
        const imageUrl = URL.createObjectURL(blob);
        this.el.nativeElement.src = imageUrl;
        
        // Nettoyer l'URL blob quand l'image est supprimée
        this.el.nativeElement.onload = () => {
          console.log('📸 Image affichée avec succès');
        };
      },
      error: (error) => {
        console.error('❌ Erreur lors du chargement de l\'image sécurisée:', error);
        if (this.fallbackSrc) {
          this.el.nativeElement.src = this.fallbackSrc;
        } else {
          // Émettre un événement d'erreur pour le composant parent
          this.el.nativeElement.dispatchEvent(new Event('error'));
        }
      }
    });
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
    
    // Nettoyer les URLs blob créées
    const src = this.el.nativeElement.src;
    if (src && src.startsWith('blob:')) {
      URL.revokeObjectURL(src);
    }
  }
}