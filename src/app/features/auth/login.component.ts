import { AfterViewInit, Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { AuthService } from '../../core/auth/auth.service';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { environment } from '../../../environments/environment';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: {
            client_id: string;
            callback: (res: { credential: string }) => void;
          }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatDividerModule,
    TranslatePipe
  ],
  template: `
    <div class="auth-wrapper">
      <mat-card class="auth-card" appearance="outlined">
        <mat-card-header>
          <mat-card-title>{{ 'auth.loginTitle' | t }}</mat-card-title>
          <mat-card-subtitle>{{ 'app.subtitle' | t }}</mat-card-subtitle>
        </mat-card-header>

        <mat-card-content>
          @if (errorMessage()) {
            <div class="error-banner">{{ errorMessage() }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" class="auth-form">
            <mat-form-field appearance="outline">
              <mat-label>{{ 'auth.email' | t }}</mat-label>
              <input matInput type="email" formControlName="email" autocomplete="email" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>{{ 'auth.password' | t }}</mat-label>
              <input matInput type="password" formControlName="password" autocomplete="current-password" />
            </mat-form-field>

            <button mat-flat-button type="submit" [disabled]="form.invalid || loading()">
              {{ 'auth.signIn' | t }}
            </button>
          </form>

          @if (hasGoogleClientId) {
            <div class="divider-label">
              <mat-divider></mat-divider>
              <span>{{ 'auth.orGoogle' | t }}</span>
            </div>
            <div #googleBtn class="google-btn-host"></div>
          }
        </mat-card-content>

        <mat-card-actions align="end">
          <span>{{ 'auth.noAccount' | t }}</span>
          <a mat-button routerLink="/register">{{ 'auth.signUp' | t }}</a>
        </mat-card-actions>
      </mat-card>
    </div>
  `,
  styles: [`
    .auth-wrapper {
      display: flex;
      justify-content: center;
      padding: 48px 16px;
    }
    .auth-card {
      width: 100%;
      max-width: 440px;
      padding: 8px;
    }
    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-top: 16px;
    }
    .error-banner {
      background: #fdecea;
      color: #b71c1c;
      border-radius: 8px;
      padding: 10px 12px;
      margin-top: 12px;
      font-size: 14px;
    }
    .divider-label {
      margin: 20px 0 12px;
      text-align: center;
      font-size: 13px;
      color: #556252;
    }
    .google-btn-host {
      display: flex;
      justify-content: center;
      min-height: 44px;
    }
  `]
})
export class LoginComponent implements AfterViewInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  @ViewChild('googleBtn') googleBtn?: ElementRef<HTMLElement>;

  readonly hasGoogleClientId = !!environment.googleClientId;
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  ngAfterViewInit(): void {
    if (this.hasGoogleClientId && this.googleBtn && window.google?.accounts?.id) {
      window.google.accounts.id.initialize({
        client_id: environment.googleClientId,
        callback: ({ credential }) => this.handleGoogleCredential(credential)
      });
      window.google.accounts.id.renderButton(this.googleBtn.nativeElement, {
        theme: 'outline',
        size: 'large',
        width: 320
      });
    }
  }

  submit(): void {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.errorMessage.set(null);

    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigate(['/']);
      },
      error: err => {
        this.loading.set(false);
        this.errorMessage.set(err?.error?.detail ?? 'Authentication failed.');
      }
    });
  }

  private handleGoogleCredential(idToken: string): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.auth.loginWithGoogle(idToken).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigate(['/']);
      },
      error: err => {
        this.loading.set(false);
        this.errorMessage.set(err?.error?.detail ?? 'Google sign-in failed.');
      }
    });
  }
}
