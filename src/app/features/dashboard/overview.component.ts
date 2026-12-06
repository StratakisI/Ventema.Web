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
  templateUrl: './overview.component.html',
  styleUrl: './overview.component.scss'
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
