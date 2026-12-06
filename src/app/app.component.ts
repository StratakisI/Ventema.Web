import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from './core/auth/auth.service';
import { I18nService, SupportedLang } from './core/i18n/i18n.service';
import { TranslatePipe } from './shared/pipes/translate.pipe';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    TranslatePipe
  ],
  template: `
    <mat-toolbar class="top-toolbar">
      <a routerLink="/" class="brand">
        <mat-icon>spa</mat-icon>
        <span>{{ 'app.title' | t }}</span>
      </a>

      <span class="spacer"></span>

      @if (auth.isAuthenticated()) {
        <nav class="desktop-nav">
          <a mat-button routerLink="/" routerLinkActive="active-nav" [routerLinkActiveOptions]="{ exact: true }">
            <mat-icon>home</mat-icon> {{ 'app.nav.overview' | t }}
          </a>
          <a mat-button routerLink="/fields" routerLinkActive="active-nav">
            <mat-icon>landscape</mat-icon> {{ 'app.nav.fields' | t }}
          </a>
          <a mat-button routerLink="/season" routerLinkActive="active-nav">
            <mat-icon>agriculture</mat-icon> {{ 'app.nav.season' | t }}
          </a>
          <a mat-button routerLink="/analytics" routerLinkActive="active-nav">
            <mat-icon>bar_chart</mat-icon> {{ 'app.nav.analytics' | t }}
          </a>
          <a mat-button routerLink="/profile" routerLinkActive="active-nav">
            <mat-icon>person</mat-icon> {{ 'app.nav.profile' | t }}
          </a>
          <button mat-button (click)="auth.logout()">
            <mat-icon>logout</mat-icon> {{ 'app.nav.logout' | t }}
          </button>
        </nav>

        <button mat-icon-button class="mobile-only" (click)="auth.logout()" [attr.aria-label]="'app.nav.logout' | t">
          <mat-icon>logout</mat-icon>
        </button>
      } @else {
        <a mat-button routerLink="/login">
          <mat-icon>login</mat-icon> {{ 'app.nav.login' | t }}
        </a>
        <a mat-button routerLink="/register">
          <mat-icon>person_add</mat-icon> {{ 'app.nav.register' | t }}
        </a>
      }

      <button mat-stroked-button class="lang-toggle" (click)="toggleLanguage()">
        <mat-icon>translate</mat-icon>
        <span>{{ i18n.lang() === 'el' ? 'EN' : 'ΕΛ' }}</span>
      </button>
    </mat-toolbar>

    <main [class.has-bottom-nav]="auth.isAuthenticated()">
      <router-outlet></router-outlet>
    </main>

    @if (auth.isAuthenticated()) {
      <nav class="mobile-bottom-nav" aria-label="Mobile Navigation">
        <a routerLink="/" routerLinkActive="active-tab" [routerLinkActiveOptions]="{ exact: true }">
          <mat-icon>home</mat-icon>
          <span>{{ 'app.nav.overview' | t }}</span>
        </a>
        <a routerLink="/fields" routerLinkActive="active-tab">
          <mat-icon>landscape</mat-icon>
          <span>{{ 'app.nav.fields' | t }}</span>
        </a>
        <a routerLink="/season" routerLinkActive="active-tab">
          <mat-icon>agriculture</mat-icon>
          <span>{{ 'app.nav.season' | t }}</span>
        </a>
        <a routerLink="/analytics" routerLinkActive="active-tab">
          <mat-icon>bar_chart</mat-icon>
          <span>{{ 'app.nav.analytics' | t }}</span>
        </a>
        <a routerLink="/profile" routerLinkActive="active-tab">
          <mat-icon>person</mat-icon>
          <span>{{ 'app.nav.profile' | t }}</span>
        </a>
      </nav>
    }
  `,
  styles: [`
    .top-toolbar {
      position: sticky;
      top: 0;
      z-index: 1000;
      background: #234726;
      color: #ffffff;
      gap: 6px;
    }
    .top-toolbar a,
    .top-toolbar button {
      color: #ffffff;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      text-decoration: none;
      font-weight: 600;
      font-size: 19px;
      letter-spacing: 0.3px;
    }
    .desktop-nav {
      display: none;
      align-items: center;
      gap: 2px;
    }
    .active-nav {
      background: rgba(255, 255, 255, 0.16);
      border-radius: 8px;
    }
    .lang-toggle {
      border-color: rgba(255, 255, 255, 0.5) !important;
      min-width: 56px;
      margin-left: 4px;
    }
    .lang-toggle mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      margin-right: 4px;
    }
    .mobile-bottom-nav {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      z-index: 1000;
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      background: #ffffff;
      border-top: 1px solid #d5dfd2;
      box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.06);
      padding-bottom: env(safe-area-inset-bottom, 0px);
    }
    .mobile-bottom-nav a {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;
      padding: 8px 4px;
      min-height: 56px;
      text-decoration: none;
      color: #4f5e4d;
      font-size: 11px;
      font-weight: 500;
      text-align: center;
    }
    .mobile-bottom-nav a mat-icon {
      font-size: 22px;
      width: 22px;
      height: 22px;
    }
    .mobile-bottom-nav a.active-tab {
      color: #234726;
      font-weight: 700;
      background: #eef5ec;
    }
    main.has-bottom-nav {
      padding-bottom: 76px;
    }
    @media (min-width: 860px) {
      .desktop-nav {
        display: flex;
      }
      .mobile-only,
      .mobile-bottom-nav {
        display: none;
      }
      main.has-bottom-nav {
        padding-bottom: 16px;
      }
    }
  `]
})
export class AppComponent {
  readonly auth = inject(AuthService);
  readonly i18n = inject(I18nService);

  toggleLanguage(): void {
    const next: SupportedLang = this.i18n.lang() === 'el' ? 'en' : 'el';
    void this.i18n.setLanguage(next);
  }
}
