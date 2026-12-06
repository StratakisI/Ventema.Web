import { Component, Input, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { AnalyticsService } from '../../core/services/analytics.service';
import { SeasonsService } from '../../core/services/seasons.service';
import { FieldsService } from '../../core/services/fields.service';
import { HarvestSeasonDto } from '../../core/models/season.models';
import {
  FieldOwnershipType,
  FieldSummaryDto,
  StakeholderRelationship
} from '../../core/models/field.models';
import {
  FieldSettlementReportDto,
  MultiSeasonTrendsDto,
  SeasonAnalyticsDashboardDto
} from '../../core/models/analytics.models';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-analytics-dashboard',
  standalone: true,
  imports: [
    FormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressBarModule,
    MatButtonToggleModule,
    MatIconModule,
    MatChipsModule,
    TranslatePipe
  ],
  templateUrl: './analytics-dashboard.component.html',
  styleUrl: './analytics-dashboard.component.scss'
})
export class AnalyticsDashboardComponent implements OnInit {
  @Input() embedded = false;

  private readonly analytics = inject(AnalyticsService);
  private readonly seasonsService = inject(SeasonsService);
  private readonly fieldsService = inject(FieldsService);

  readonly seasons = signal<HarvestSeasonDto[]>([]);
  readonly fields = signal<FieldSummaryDto[]>([]);
  readonly seasonId = signal<string | null>(null);
  readonly wage = signal(50);
  readonly ownershipFilter = signal<'all' | 'owned' | 'rented' | 'misaka'>('all');

  readonly dashboard = signal<SeasonAnalyticsDashboardDto | null>(null);

  readonly filteredFieldAnalytics = computed(() => {
    const list = this.dashboard()?.fields ?? [];
    const mode = this.ownershipFilter();
    if (mode === 'owned') return list.filter(f => f.ownershipType === FieldOwnershipType.Owned);
    if (mode === 'rented') {
      return list.filter(
        f =>
          f.ownershipType === FieldOwnershipType.RentedCash ||
          f.ownershipType === FieldOwnershipType.RentedOilPerTree
      );
    }
    if (mode === 'misaka') return list.filter(f => f.ownershipType === FieldOwnershipType.Misaka);
    return list;
  });

  readonly filteredSummary = computed(() => {
    const list = this.filteredFieldAnalytics();
    return {
      count: list.length,
      olivesKg: Math.round(list.reduce((s, f) => s + f.harvestedOlivesKg, 0) * 100) / 100,
      netOilKg: Math.round(list.reduce((s, f) => s + f.netOilKg, 0) * 100) / 100,
      cashExpenses: Math.round(list.reduce((s, f) => s + f.expenses.totalCashExpenses, 0) * 100) / 100
    };
  });
  readonly trends = signal<MultiSeasonTrendsDto | null>(null);
  readonly settlement = signal<FieldSettlementReportDto | null>(null);
  readonly settlementFieldId = signal<string | null>(null);

  private readonly maxTrendOil = computed(() => {
    const t = this.trends();
    return t ? Math.max(1, ...t.seasons.map(s => s.netOilKg)) : 1;
  });

  private wageTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    this.fieldsService.getMyFields().subscribe(list => {
      this.fields.set(list);
      if (list.length > 0) this.settlementFieldId.set(list[0].id);
    });

    this.analytics.getTrends().subscribe(t => this.trends.set(t));

    this.seasonsService.getSeasons().subscribe(list => {
      this.seasons.set(list);
      if (list.length > 0) this.onSeasonChange(list[0].id);
    });
  }

  onSeasonChange(id: string): void {
    this.seasonId.set(id);
    this.reload();
  }

  onWageChange(value: number | null): void {
    this.wage.set(Math.max(0, Number(value ?? 0)));
    if (this.wageTimer) clearTimeout(this.wageTimer);
    this.wageTimer = setTimeout(() => this.reload(), 400);
  }

  onSettlementFieldChange(fieldId: string): void {
    this.settlementFieldId.set(fieldId);
    this.loadSettlement();
  }

  private reload(): void {
    const id = this.seasonId();
    if (!id) return;
    this.analytics.getSeasonAnalytics(id, this.wage()).subscribe(d => this.dashboard.set(d));
    this.loadSettlement();
  }

  private loadSettlement(): void {
    const seasonId = this.seasonId();
    const fieldId = this.settlementFieldId();
    if (!seasonId || !fieldId) return;
    this.analytics.getSettlement(seasonId, fieldId).subscribe({
      next: r => this.settlement.set(r),
      error: () => this.settlement.set(null)
    });
  }

  expenseRows(d: SeasonAnalyticsDashboardDto): { key: string; amount: number; percent: number }[] {
    const e = d.expenses;
    const rows = [
      { key: 'analytics.expHarvestLabor', amount: e.harvestLaborCost },
      { key: 'analytics.expMillCash', amount: e.millCashFees },
      { key: 'analytics.expFertilizer', amount: e.fertilizerCost },
      { key: 'analytics.expSprays', amount: e.pestAndWeedSprayCost },
      { key: 'analytics.expTillage', amount: e.tillageCost },
      { key: 'analytics.expPruningOther', amount: e.pruningAndOtherCost },
      { key: 'analytics.expIrrigation', amount: e.irrigationCost },
      { key: 'analytics.expRentCash', amount: e.rentCashCost }
    ].filter(r => r.amount > 0);

    const total = e.totalCashExpenses || 1;
    return rows.map(r => ({ ...r, percent: Math.round((r.amount / total) * 100) }));
  }

  trendPercent(netOilKg: number, _t: MultiSeasonTrendsDto): number {
    return Math.round((netOilKg / this.maxTrendOil()) * 100);
  }

  ownershipKey(type: FieldOwnershipType): string {
    switch (type) {
      case FieldOwnershipType.RentedCash:
        return 'fields.ownershipRentedCash';
      case FieldOwnershipType.RentedOilPerTree:
        return 'fields.ownershipRentedOilPerTree';
      case FieldOwnershipType.Misaka:
        return 'fields.ownershipMisaka';
      default:
        return 'fields.ownershipOwned';
    }
  }

  relationshipKey(rel: StakeholderRelationship): string {
    switch (rel) {
      case StakeholderRelationship.Owner:
        return 'fields.relOwner';
      case StakeholderRelationship.Manager:
        return 'fields.relManager';
      case StakeholderRelationship.FamilyHelper:
        return 'fields.relFamily';
      default:
        return 'fields.relCoOwner';
    }
  }
}
