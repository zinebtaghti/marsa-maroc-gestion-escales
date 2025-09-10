// src/app/shared/components/page-layout/page-layout.component.ts
import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-page-layout',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="page-container">
      <div class="page-header" *ngIf="title || subtitle">
        <h1 *ngIf="title">{{ title }}</h1>
        <p *ngIf="subtitle">{{ subtitle }}</p>
      </div>
      
      <div class="page-content">
        <ng-content></ng-content>
      </div>
    </div>
  `,
  styleUrls: ['./page-layout.component.scss']
})
export class PageLayoutComponent {
  @Input() title?: string;
  @Input() subtitle?: string;
}