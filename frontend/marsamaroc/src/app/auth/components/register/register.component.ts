import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { TerminalService } from '../../../features/terminals/services/terminal.service'; // ⬅️ ADD TERMINAL SERVICE
import { RegisterRequest } from '../../models/register-request.model';
import { TerminalDto } from '../../../features/terminals/models/terminal.model'; // ⬅️ USE CORRECT TERMINAL DTO

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent implements OnInit {
  registerForm: FormGroup;
  loading = false;
  error: string | null = null;
  success: string | null = null;
  terminals: TerminalDto[] = []; // ⬅️ USE CORRECT TERMINAL DTO
  loadingTerminals = false; // ⬅️ ADD LOADING STATE FOR TERMINALS

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private terminalService: TerminalService, // ⬅️ INJECT TERMINAL SERVICE
    private router: Router
  ) {
    this.registerForm = this.formBuilder.group({
      username: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      firstName: ['', [Validators.required]],
      lastName: ['', [Validators.required]],
      phoneNumber: ['', [Validators.required, Validators.pattern(/^[+]?[\d\s\-\(\)]+$/)]],
      assignedTerminalId: [null, [Validators.required]], // ⬅️ ADD REQUIRED TERMINAL ID FIELD
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    }, { validators: this.passwordMatchValidator });
  }

  ngOnInit(): void {
    this.loadTerminals(); // ⬅️ LOAD TERMINALS ON INIT
  }

  // ⬅️ ADD METHOD TO LOAD TERMINALS USING TERMINAL SERVICE
  async loadTerminals(): Promise<void> {
    this.loadingTerminals = true;
    try {
      this.terminals = await this.terminalService.getAllTerminals().toPromise() || [];
      console.log('✅ Terminals loaded for registration:', this.terminals.length);
    } catch (error) {
      console.error('❌ Error loading terminals:', error);
      this.terminals = [];
      // Optionally show error message to user
      this.error = 'Unable to load terminals. Please try again later.';
    } finally {
      this.loadingTerminals = false;
    }
  }

  passwordMatchValidator(form: FormGroup) {
    const password = form.get('password');
    const confirmPassword = form.get('confirmPassword');
    return password && confirmPassword && password.value === confirmPassword.value 
      ? null : { passwordMismatch: true };
  }

  async checkUsernameAvailability(): Promise<void> {
    const username = this.registerForm.get('username')?.value;
    if (username && username.length >= 3) {
      try {
        const result = await this.authService.checkAvailability(username).toPromise();
        if (!result?.available) {
          this.registerForm.get('username')?.setErrors({ unavailable: true });
        }
      } catch (error) {
        console.error('Error checking username availability:', error);
      }
    }
  }

  async checkEmailAvailability(): Promise<void> {
    const email = this.registerForm.get('email')?.value;
    if (email && this.registerForm.get('email')?.valid) {
      try {
        const result = await this.authService.checkAvailability(undefined, email).toPromise();
        if (!result?.available) {
          this.registerForm.get('email')?.setErrors({ unavailable: true });
        }
      } catch (error) {
        console.error('Error checking email availability:', error);
      }
    }
  }

  onSubmit(): void {
    if (this.registerForm.valid) {
      this.loading = true;
      this.error = null;
      this.success = null;

      const registerData: RegisterRequest = {
        username: this.registerForm.value.username,
        email: this.registerForm.value.email,
        firstName: this.registerForm.value.firstName,
        lastName: this.registerForm.value.lastName,
        phoneNumber: this.registerForm.value.phoneNumber,
        password: this.registerForm.value.password,
        role: 'OPERATOR', // ⬅️ Default role for self-registration
        assignedTerminalId: this.registerForm.value.assignedTerminalId // ⬅️ ADD REQUIRED TERMINAL ID
      };

      this.authService.register(registerData).subscribe({
        next: (response) => {
          this.success = 'Compte créé avec succès! Vous pouvez maintenant vous connecter.';
          this.registerForm.reset();
          setTimeout(() => {
            this.router.navigate(['/login']);
          }, 2000);
        },
        error: (error) => {
          this.error = error.error?.error || 'Erreur lors de la création du compte';
          console.error('Registration error:', error);
        },
        complete: () => {
          this.loading = false;
        }
      });
    } else {
      this.markFormGroupTouched();
    }
  }

  onBackToLogin(): void {
    this.router.navigate(['/login']);
  }

  private markFormGroupTouched(): void {
    Object.keys(this.registerForm.controls).forEach(key => {
      this.registerForm.get(key)?.markAsTouched();
    });
  }

  // ⬅️ GETTERS
  get username() { return this.registerForm.get('username'); }
  get email() { return this.registerForm.get('email'); }
  get firstName() { return this.registerForm.get('firstName'); }
  get lastName() { return this.registerForm.get('lastName'); }
  get phoneNumber() { return this.registerForm.get('phoneNumber'); }
  get assignedTerminalId() { return this.registerForm.get('assignedTerminalId'); } // ⬅️ ADD TERMINAL GETTER
  get password() { return this.registerForm.get('password'); }
  get confirmPassword() { return this.registerForm.get('confirmPassword'); }
}