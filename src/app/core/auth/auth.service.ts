import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, firstValueFrom, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthResponseDto,
  UpdateProfileRequest,
  UserProfileDto
} from '../models/auth.models';
import { I18nService } from '../i18n/i18n.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);

  private readonly accessTokenSignal = signal<string | null>(null);
  readonly currentUser = signal<UserProfileDto | null>(null);
  readonly isAuthenticated = computed(() => !!this.accessTokenSignal() && !!this.currentUser());

  get accessToken(): string | null {
    return this.accessTokenSignal();
  }

  async tryRestoreSession(): Promise<void> {
    await firstValueFrom(
      this.refresh().pipe(
        catchError(() => {
          this.clearSession();
          return of(null);
        })
      )
    );
  }

  register(email: string, password: string, displayName: string): Observable<AuthResponseDto> {
    return this.http
      .post<AuthResponseDto>(
        `${environment.apiBaseUrl}/auth/register`,
        {
          email,
          password,
          displayName,
          preferredLanguage: this.i18n.lang()
        },
        { withCredentials: true }
      )
      .pipe(tap(res => this.applySession(res)));
  }

  login(email: string, password: string): Observable<AuthResponseDto> {
    return this.http
      .post<AuthResponseDto>(
        `${environment.apiBaseUrl}/auth/login`,
        { email, password },
        { withCredentials: true }
      )
      .pipe(tap(res => this.applySession(res)));
  }

  loginWithGoogle(idToken: string): Observable<AuthResponseDto> {
    return this.http
      .post<AuthResponseDto>(
        `${environment.apiBaseUrl}/auth/google`,
        { idToken, preferredLanguage: this.i18n.lang() },
        { withCredentials: true }
      )
      .pipe(tap(res => this.applySession(res)));
  }

  refresh(): Observable<AuthResponseDto> {
    return this.http
      .post<AuthResponseDto>(
        `${environment.apiBaseUrl}/auth/refresh`,
        {},
        { withCredentials: true }
      )
      .pipe(tap(res => this.applySession(res)));
  }

  logout(): void {
    this.http
      .post(`${environment.apiBaseUrl}/auth/logout`, {}, { withCredentials: true })
      .pipe(catchError(() => of(null)))
      .subscribe(() => {
        this.clearSession();
        void this.router.navigate(['/login']);
      });
  }

  updateMyProfile(payload: UpdateProfileRequest): Observable<UserProfileDto> {
    return this.http
      .put<UserProfileDto>(`${environment.apiBaseUrl}/profile/me`, payload, {
        withCredentials: true
      })
      .pipe(
        tap(updated => {
          this.currentUser.set(updated);
          void this.i18n.setLanguage(updated.preferredLanguage);
        })
      );
  }

  private applySession(res: AuthResponseDto): void {
    this.accessTokenSignal.set(res.accessToken);
    this.currentUser.set(res.user);
    if (res.user.preferredLanguage === 'el' || res.user.preferredLanguage === 'en') {
      void this.i18n.setLanguage(res.user.preferredLanguage);
    }
  }

  clearSession(): void {
    this.accessTokenSignal.set(null);
    this.currentUser.set(null);
  }
}
