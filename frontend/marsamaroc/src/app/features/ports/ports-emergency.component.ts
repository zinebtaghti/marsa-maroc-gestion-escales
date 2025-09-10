// src/app/features/ports/ports-emergency.component.ts
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { PortService } from './services/port.service';

@Component({
  selector: 'app-ports-emergency',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  template: `
    <div style="padding: 50px; text-align: center; background: #f0f9ff;">
      <h1 style="color: green;">🎉 SUCCESS! - Étape 1</h1>
      <p style="font-size: 18px;">Imports de base OK</p>
      <button (click)="testRouter()">Test Router</button>
      <p>Status: {{ status }}</p>
    </div>
  `
})
export class PortsEmergencyComponent {
  status = 'Imports de base chargés';

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private portService: PortService  // ← Ajout du PortService
  ) {
    console.log('🚀 PortsEmergencyComponent avec imports de base créé!');
    this.status = 'Constructor OK';
  }

  testRouter() {
    this.status = 'Router test...';
    console.log('Router test:', this.router);
  }
}