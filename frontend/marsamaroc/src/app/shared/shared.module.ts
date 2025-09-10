import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { NavigationBarComponent } from './components/navigation-bar/navigation-bar.component';
import { PageLayoutComponent } from './components/page-layout/page-layout.component';

// Composants partagés (à créer selon vos besoins)
// import { LoadingSpinnerComponent } from './components/loading-spinner/loading-spinner.component';
// import { ConfirmDialogComponent } from './components/confirm-dialog/confirm-dialog.component';

@NgModule({
  declarations: [
    // LoadingSpinnerComponent,
    // ConfirmDialogComponent
  ],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    RouterModule,
    NavigationBarComponent,
    PageLayoutComponent
  ],
  exports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    RouterModule,
    NavigationBarComponent,
    PageLayoutComponent
    // LoadingSpinnerComponent,
    // ConfirmDialogComponent
  ]
})
export class SharedModule { }