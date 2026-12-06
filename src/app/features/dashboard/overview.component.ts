import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthService } from '../../core/auth/auth.service';
import { SeasonsService } from '../../core/services/seasons.service';
import { AnalyticsService } from '../../core/services/analytics.service';
import { SeasonAnalyticsDashboardDto } from '../../core/models/analytics.models';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-overview',
  standalone: true,
  imports: [
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    TranslatePipe
  ],
  template: `
    <div class="page-container home-stack">
      <header class="hero">
        <h1>{{ 'dashboard.welcome' | t }} {{ auth.currentUser()?.displayName }}</h1>
        <p class="hero-subtitle">{{ 'dashboard.completenessNote' | t }}</p>
      </header>

      <!-- Compact Summary Statistics -->
      @if (summary(); as d) {
        <section class="summary-section">
          <div class="summary-header">
            <div class="season-title">
              <mat-icon>insights</mat-icon>
              <strong>{{ d.seasonName }}</strong>
              <span class="completeness-chip">{{ d.overallCompletenessPercent }}%</span>
            </div>
            <a mat-button routerLink="/analytics">
              <span>{{ 'analytics.viewFullAnalytics' | t }}</span>
              <mat-icon>arrow_forward</mat-icon>
            </a>
          </div>

          <mat-progress-bar mode="determinate" [value]="d.overallCompletenessPercent"></mat-progress-bar>

          <div class="kpi-strip">
            <div class="kpi">
              <span class="label">{{ 'season.kpiOlivesHarvested' | t }}</span>
              <strong>{{ d.totalHarvestedOlivesKg }} kg</strong>
            </div>

            <div class="kpi">
              <span class="label">{{ 'season.kpiNetOil' | t }}</span>
              <strong>{{ d.totalNetOilKg }} kg</strong>
              <span class="sub">{{ d.totalNetOilLiters }} L • {{ d.totalNetOilTins }} {{ 'season.tinsUnit' | t }}</span>
            </div>

            @if (d.overallExtractionYieldPercent !== null) {
              <div class="kpi">
                <span class="label">{{ 'analytics.kpiYield' | t }}</span>
                <strong>{{ d.overallExtractionYieldPercent }}%</strong>
              </div>
            }

            @if (d.totalSalesRevenueNet > 0) {
              <div class="kpi">
                <span class="label">{{ 'analytics.kpiCashProfit' | t }}</span>
                <strong [class.neg]="d.realizedCashNetProfit < 0">{{ d.realizedCashNetProfit }} €</strong>
              </div>
            } @else if (d.expenses.totalCashExpenses > 0) {
              <div class="kpi">
                <span class="label">{{ 'season.kpiTotalExpenses' | t }}</span>
                <strong>{{ d.expenses.totalCashExpenses }} €</strong>
              </div>
            }

            @if (d.totalNetOilKg > 0) {
              <div class="kpi">
                <span class="label">{{ 'analytics.kpiUnsold' | t }}</span>
                <strong>{{ d.remainingUnsoldOilKg }} kg</strong>
              </div>
            }
          </div>
        </section>
      }

      <!-- Quick Actions at the Bottom -->
      <section class="quick-actions">
        <div class="grid">
          <mat-card appearance="outlined">
            <mat-card-header>
              <mat-icon mat-card-avatar>map</mat-icon>
              <mat-card-title>{{ 'dashboard.cardFieldsTitle' | t }}</mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <p>{{ 'dashboard.cardFieldsDesc' | t }}</p>
            </mat-card-content>
            <mat-card-actions>
              <a mat-flat-button routerLink="/fields">
                <mat-icon>landscape</mat-icon> {{ 'dashboard.cardFieldsBtn' | t }}
              </a>
            </mat-card-actions>
          </mat-card>

          <mat-card appearance="outlined">
            <mat-card-header>
              <mat-icon mat-card-avatar>event_note</mat-icon>
              <mat-card-title>{{ 'dashboard.cardPlannerTitle' | t }}</mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <p>{{ 'dashboard.cardPlannerDesc' | t }}</p>
            </mat-card-content>
            <mat-card-actions>
              <a mat-flat-button routerLink="/season">
                <mat-icon>agriculture</mat-icon> {{ 'app.nav.season' | t }}
              </a>
            </mat-card-actions>
          </mat-card>

          <mat-card appearance="outlined">
            <mat-card-header>
              <mat-icon mat-card-avatar>water_drop</mat-icon>
              <mat-card-title>{{ 'dashboard.cardMillTitle' | t }}</mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <p>{{ 'dashboard.cardMillDesc' | t }}</p>
            </mat-card-content>
            <mat-card-actions>
              <a mat-flat-button routerLink="/analytics">
                <mat-icon>bar_chart</mat-icon> {{ 'app.nav.analytics' | t }}
              </a>
              <a mat-button routerLink="/profile">
                <mat-icon>person</mat-icon> {{ 'app.nav.profile' | t }}
              </a>
            </mat-card-actions>
          </mat-card>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .home-stack {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    .hero h1 {
      margin: 0 0 8px;
      font-weight: 500;
    }
    .hero-subtitle {
      margin: 0;
      color: #4f5d4d;
      font-size: 15px;
      line-height: 1.5;
      max-width: 720px;
    }
    .summary-section {
      display: flex;
      flex-direction: column;
      gap: 12px;
      background: #ffffff;
      border: 1px solid #d7e1d4;
      border-radius: 12px;
      padding: 16px;
    }
    .summary-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    .season-title {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 16px;
      color: #1d3b20;
    }
    .completeness-chip {
      font-size: 12px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 999px;
      background: #eef5ec;
      color: #234726;
    }
    .kpi-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 10px;
      margin-top: 4px;
    }
    .kpi {
      background: #f7faf6;
      border: 1px solid #e1e9de;
      border-radius: 8px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .kpi .label {
      font-size: 12px;
      color: #546352;
    }
    .kpi strong {
      font-size: 19px;
      color: #1d3b20;
    }
    .kpi .sub {
      font-size: 12px;
      color: #566454;
    }
    .neg {
      color: #b71c1c !important;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 16px;
    }
  `]
})
export class OverviewComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly seasonsService = inject(SeasonsService);
  private readonly analyticsService = inject(AnalyticsService);

  readonly summary = signal<SeasonAnalyticsDashboardDto | null>(null);

  ngOnInit(): void {
    this.seasonsService.getSeasons().subscribe(seasons => {
      if (seasons.length > 0) {
        this.analyticsService.getSeasonAnalytics(seasons[0].id, 50).subscribe(dto => {
          this.summary.set(dto);
        });
      }
    });
  }
}
