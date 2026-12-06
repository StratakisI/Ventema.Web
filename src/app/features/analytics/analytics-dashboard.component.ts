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
  template: `
    <div [class.page-container]="!embedded" class="stack">
      <div class="top-row">
        <h1>{{ 'analytics.title' | t }}</h1>

        <div class="controls">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>{{ 'season.selectSeason' | t }}</mat-label>
            <mat-select [ngModel]="seasonId()" (ngModelChange)="onSeasonChange($event)">
              @for (s of seasons(); track s.id) {
                <mat-option [value]="s.id">{{ s.name }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="wage-field">
            <mat-label>{{ 'analytics.familyWage' | t }}</mat-label>
            <input matInput type="number" min="0" step="5" [ngModel]="wage()" (ngModelChange)="onWageChange($event)" />
          </mat-form-field>
        </div>
      </div>

      @if (!seasonId()) {
        <mat-card appearance="outlined"><mat-card-content>{{ 'season.noSeasons' | t }}</mat-card-content></mat-card>
      }

      @if (dashboard(); as d) {
        <!-- Completeness meter -->
        <mat-card appearance="outlined">
          <mat-card-content class="stack-sm">
            <div class="meter-head">
              <strong>{{ 'analytics.completenessTitle' | t }}: {{ d.overallCompletenessPercent }}%</strong>
            </div>
            <mat-progress-bar mode="determinate" [value]="d.overallCompletenessPercent"></mat-progress-bar>
            <p class="muted">{{ 'analytics.completenessNote' | t }}</p>
            @if (d.missingHintCodes.length > 0) {
              <ul class="hints">
                @for (h of d.missingHintCodes; track h) {
                  <li>{{ ('analytics.hint_' + h) | t }}</li>
                }
              </ul>
            }
          </mat-card-content>
        </mat-card>

        <!-- KPI strip: only show what we can compute -->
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
          @if (d.overallCashBreakEvenPerKgOil !== null) {
            <div class="kpi">
              <span class="label">{{ 'analytics.kpiBreakEvenCash' | t }}</span>
              <strong>{{ d.overallCashBreakEvenPerKgOil }} €/kg</strong>
            </div>
          }
          @if (d.overallEconomicBreakEvenPerKgOil !== null && d.expenses.imputedFamilyLaborCost > 0) {
            <div class="kpi">
              <span class="label">{{ 'analytics.kpiBreakEvenEconomic' | t }}</span>
              <strong>{{ d.overallEconomicBreakEvenPerKgOil }} €/kg</strong>
            </div>
          }
          @if (d.totalSalesRevenueNet > 0) {
            <div class="kpi">
              <span class="label">{{ 'analytics.kpiCashProfit' | t }}</span>
              <strong [class.neg]="d.realizedCashNetProfit < 0">{{ d.realizedCashNetProfit }} €</strong>
            </div>
            @if (d.expenses.imputedFamilyLaborCost > 0) {
              <div class="kpi">
                <span class="label">{{ 'analytics.kpiEconomicProfit' | t }}</span>
                <strong [class.neg]="d.realizedEconomicNetProfit < 0">{{ d.realizedEconomicNetProfit }} €</strong>
              </div>
            }
          }
          @if (d.totalNetOilKg > 0) {
            <div class="kpi">
              <span class="label">{{ 'analytics.kpiUnsold' | t }}</span>
              <strong>{{ d.remainingUnsoldOilKg }} kg</strong>
            </div>
          }
          @if (d.totalOilRentPaidKg > 0 || d.totalMisakaPartnerOilKg > 0) {
            <div class="kpi">
              <span class="label">{{ 'analytics.kpiYourNetOil' | t }}</span>
              <strong>{{ d.yourNetOilShareKg }} kg</strong>
              <span class="sub">{{ d.yourNetOilShareLiters }} L • {{ d.yourNetOilShareTins }} {{ 'season.tinsUnit' | t }}</span>
            </div>
            @if (d.totalOilRentPaidKg > 0) {
              <div class="kpi">
                <span class="label">{{ 'analytics.kpiRentOilDeduction' | t }}</span>
                <strong class="neg">-{{ d.totalOilRentPaidKg }} kg</strong>
              </div>
            }
            @if (d.totalMisakaPartnerOilKg > 0) {
              <div class="kpi">
                <span class="label">{{ 'analytics.kpiMisakaPartnerOil' | t }}</span>
                <strong class="neg">-{{ d.totalMisakaPartnerOilKg }} kg</strong>
              </div>
            }
            @if (d.yourCashBreakEvenPerKgOil !== null) {
              <div class="kpi">
                <span class="label">{{ 'analytics.kpiYourBreakEven' | t }}</span>
                <strong>{{ d.yourCashBreakEvenPerKgOil }} €/kg</strong>
              </div>
            }
            @if (d.totalSalesRevenueNet > 0) {
              <div class="kpi">
                <span class="label">{{ 'analytics.kpiYourProfit' | t }}</span>
                <strong [class.neg]="d.yourRealizedNetProfit < 0">{{ d.yourRealizedNetProfit }} €</strong>
              </div>
            }
            @if (d.totalNetOilKg > 0) {
              <div class="kpi">
                <span class="label">{{ 'analytics.kpiYourUnsold' | t }}</span>
                <strong>{{ d.yourRemainingUnsoldOilKg }} kg</strong>
              </div>
            }
          }
        </div>

        <!-- Expense breakdown -->
        @if (d.expenses.totalCashExpenses > 0) {
          <mat-card appearance="outlined">
            <mat-card-header><mat-card-title>{{ 'analytics.expensesTitle' | t }}</mat-card-title></mat-card-header>
            <mat-card-content class="stack-sm">
              @for (row of expenseRows(d); track row.key) {
                <div class="bar-row">
                  <span class="bar-label">{{ row.key | t }}</span>
                  <div class="bar-track"><div class="bar-fill" [style.width.%]="row.percent"></div></div>
                  <span class="bar-value">{{ row.amount }} €</span>
                </div>
              }
              @if (d.expenses.imputedFamilyLaborCost > 0) {
                <div class="muted">
                  {{ 'analytics.expImputedFamily' | t }}: {{ d.expenses.imputedFamilyLaborCost }} €
                </div>
              }
            </mat-card-content>
          </mat-card>
        }

        <!-- Per-field analysis -->
        <div class="fields-section-head">
          <h2>{{ 'analytics.fieldsTitle' | t }}</h2>
          <mat-button-toggle-group
            [value]="ownershipFilter()"
            (change)="ownershipFilter.set($event.value)"
            hideSingleSelectionIndicator="true">
            <mat-button-toggle value="all">{{ 'fields.filterAll' | t }}</mat-button-toggle>
            <mat-button-toggle value="owned">{{ 'fields.filterOwned' | t }}</mat-button-toggle>
            <mat-button-toggle value="rented">{{ 'fields.filterRented' | t }}</mat-button-toggle>
            <mat-button-toggle value="misaka">{{ 'fields.filterMisaka' | t }}</mat-button-toggle>
          </mat-button-toggle-group>
        </div>

        @if (ownershipFilter() !== 'all') {
          <div class="muted">
            {{ filteredSummary().count }} •
            {{ filteredSummary().olivesKg }} kg •
            <strong>{{ filteredSummary().netOilKg }} kg</strong> •
            {{ filteredSummary().cashExpenses }} €
          </div>
        }

        <div class="field-grid">
          @for (f of filteredFieldAnalytics(); track f.fieldId) {
            <mat-card appearance="outlined">
              <mat-card-header>
                <mat-card-title>{{ f.fieldName }}</mat-card-title>
                <mat-card-subtitle>
                  {{ ownershipKey(f.ownershipType) | t }} • {{ f.dataCompletenessPercent }}% {{ 'analytics.completenessTitle' | t }}
                </mat-card-subtitle>
              </mat-card-header>
              <mat-card-content class="stack-sm">
                <mat-progress-bar mode="determinate" [value]="f.dataCompletenessPercent"></mat-progress-bar>
                <div class="metric-list">
                  <div>{{ f.harvestedOlivesKg }} kg • {{ f.sacksCount }} {{ 'season.containerSack' | t }} • {{ f.distinctHarvestDays }} {{ 'season.daysLabel' | t }}</div>
                  @if (f.netOilKg > 0) {
                    <div><strong>{{ f.netOilKg }} kg</strong> ({{ f.netOilLiters }} L / {{ f.netOilTins }} {{ 'season.tinsUnit' | t }})</div>
                  }
                  @if (f.rentOilPaidKg > 0) { <div>{{ 'analytics.rentOilPaid' | t }}: {{ f.rentOilPaidKg }} kg</div> }
                  @if (f.expenses.rentCashCost > 0) { <div>{{ 'analytics.expRentCash' | t }}: {{ f.expenses.rentCashCost }} €</div> }
                  @if (f.extractionYieldPercent !== null) { <div>{{ 'analytics.kpiYield' | t }}: {{ f.extractionYieldPercent }}%</div> }
                  @if (f.netOilKgPerTree !== null) { <div>{{ 'analytics.perTree' | t }}: {{ f.netOilKgPerTree }}</div> }
                  @if (f.netOilKgPerStremma !== null) { <div>{{ 'analytics.perStremma' | t }}: {{ f.netOilKgPerStremma }}</div> }
                  @if (f.olivesKgPerTree !== null) { <div>{{ 'analytics.olivesPerTree' | t }}: {{ f.olivesKgPerTree }}</div> }
                  @if (f.harvestPaceKgPerWorkerDay !== null) { <div>{{ 'analytics.pacePerWorker' | t }}: {{ f.harvestPaceKgPerWorkerDay }}</div> }
                  @if (f.bestAcidityPercent !== null) { <div>{{ 'analytics.acidity' | t }}: {{ f.bestAcidityPercent }}%</div> }
                  @if (f.cashBreakEvenPerKgOil !== null) { <div>{{ 'analytics.kpiBreakEvenCash' | t }}: {{ f.cashBreakEvenPerKgOil }} €/kg</div> }
                  @if (f.rentOilPaidKg > 0 || f.yourOilSharePercent < 100 || f.yourExpenseSharePercent < 100) {
                    <div>
                      {{ 'analytics.yourShareLabel' | t }}: <strong>{{ f.yourNetOilKg }} kg</strong> ({{ f.yourNetOilLiters }} L / {{ f.yourNetOilTins }} {{ 'season.tinsUnit' | t }})@if (f.yourOilSharePercent < 100) { • {{ f.yourOilSharePercent }}% }
                    </div>
                    @if (f.yourExpenseSharePercent < 100) {
                      <div>{{ 'analytics.yourExpensesLabel' | t }}: {{ f.yourCashExpenses }} € ({{ f.yourExpenseSharePercent }}%)</div>
                    }
                    @if (f.yourCashBreakEvenPerKgOil !== null && f.yourCashBreakEvenPerKgOil !== f.cashBreakEvenPerKgOil) {
                      <div>{{ 'analytics.yourBreakEvenLabel' | t }}: <strong>{{ f.yourCashBreakEvenPerKgOil }} €/kg</strong></div>
                    }
                  }
                </div>
                @if (f.missingHintCodes.length > 0) {
                  <div class="muted hint-small">{{ ('analytics.hint_' + f.missingHintCodes[0]) | t }}</div>
                }
              </mat-card-content>
            </mat-card>
          }
        </div>

        <!-- Per-olive-mill analysis -->
        @if (d.byMill.length > 0) {
          <h2>{{ 'analytics.millsTitle' | t }}</h2>
          <div class="field-grid">
            @for (m of d.byMill; track m.millName + (m.seasonMillId ?? '')) {
              <mat-card appearance="outlined">
                <mat-card-header>
                  <mat-icon mat-card-avatar>factory</mat-icon>
                  <mat-card-title>{{ m.millName }}</mat-card-title>
                  <mat-card-subtitle>{{ m.batchesCount }} {{ 'analytics.millBatchesCount' | t }}</mat-card-subtitle>
                </mat-card-header>
                <mat-card-content class="metric-list">
                  <div>{{ m.olivesPressedKg }} kg → <strong>{{ m.netOilKg }} kg</strong> ({{ m.netOilLiters }} L / {{ m.netOilTins }} {{ 'season.tinsUnit' | t }})</div>
                  @if (m.averageYieldPercent !== null) { <div>{{ 'analytics.kpiYield' | t }}: {{ m.averageYieldPercent }}%</div> }
                  @if (m.averageAcidityPercent !== null) { <div>{{ 'analytics.avgAcidity' | t }}: {{ m.averageAcidityPercent }}%</div> }
                  @if (m.bestAcidityPercent !== null) { <div>{{ 'analytics.acidity' | t }}: {{ m.bestAcidityPercent }}%</div> }
                  @if (m.millRetainedOilKg > 0) { <div>{{ 'analytics.millRetainedTotal' | t }}: {{ m.millRetainedOilKg }} kg</div> }
                  @if (m.millCashFees > 0) { <div>{{ 'analytics.millCashTotal' | t }}: {{ m.millCashFees }} €</div> }
                </mat-card-content>
              </mat-card>
            }
          </div>
        }
      }

      <!-- Multi-season trends -->
      @if (trends(); as t) {
        @if (t.seasons.length > 1) {
          <mat-card appearance="outlined">
            <mat-card-header><mat-card-title>{{ 'analytics.trendsTitle' | t }}</mat-card-title></mat-card-header>
            <mat-card-content class="stack-sm">
              @if (t.alternateBearingPatternDetected) {
                <div class="alt-banner"><mat-icon>swap_vert</mat-icon> {{ 'analytics.alternateBearingDetected' | t }}</div>
              }
              @for (p of t.seasons; track p.seasonId) {
                <div class="bar-row">
                  <span class="bar-label">{{ p.seasonName }}</span>
                  <div class="bar-track"><div class="bar-fill oil" [style.width.%]="trendPercent(p.netOilKg, t)"></div></div>
                  <span class="bar-value">
                    {{ p.netOilKg }} kg
                    @if (p.netOilKgChangePercent !== null) {
                      <small [class.neg]="p.netOilKgChangePercent < 0">({{ p.netOilKgChangePercent > 0 ? '+' : '' }}{{ p.netOilKgChangePercent }}%)</small>
                    }
                    @if (p.alternateBearingSwing) { <mat-icon class="swing" [title]="'analytics.swingBadge' | t">swap_vert</mat-icon> }
                  </span>
                </div>
              }
            </mat-card-content>
          </mat-card>
        }
      }

      <!-- Stakeholder settlement -->
      @if (seasonId()) {
        <mat-card appearance="outlined">
          <mat-card-header><mat-card-title>{{ 'analytics.settlementTitle' | t }}</mat-card-title></mat-card-header>
          <mat-card-content class="stack-sm">
            <mat-form-field appearance="outline" subscriptSizing="dynamic">
              <mat-label>{{ 'analytics.settlementSelectField' | t }}</mat-label>
              <mat-select [ngModel]="settlementFieldId()" (ngModelChange)="onSettlementFieldChange($event)">
                @for (f of fields(); track f.id) {
                  <mat-option [value]="f.id">{{ f.name }}</mat-option>
                }
              </mat-select>
            </mat-form-field>

            @if (settlement(); as r) {
              @if (!r.sharesAreComplete) {
                <div class="warn-banner">{{ 'analytics.settlementIncomplete' | t }}</div>
              }
              <div class="muted">
                {{ r.netOilKg }} kg • {{ r.salesRevenueNet }} € • {{ r.totalCashExpenses }} €
              </div>
              @for (p of r.parties; track $index) {
                <div class="party-row">
                  <div>
                    <strong>{{ p.displayName }}</strong>
                    <span class="muted"> ({{ relationshipKey(p.relationshipType) | t }})</span>
                    <div class="sub">
                      {{ 'analytics.settlementOil' | t }}: {{ p.oilSharePercent }}% = <strong>{{ p.oilEntitlementKg }} kg</strong>
                      ({{ p.oilEntitlementTins }} {{ 'season.tinsUnit' | t }})
                    </div>
                    <div class="sub">
                      {{ 'analytics.settlementRevenue' | t }}: {{ p.salesRevenueShareNet }} € •
                      {{ 'analytics.settlementExpense' | t }}: {{ p.expenseSharePercent }}% = {{ p.expenseShareAmount }} €
                    </div>
                  </div>
                  <strong [class.neg]="p.netPositionOnSoldOil < 0">
                    {{ 'analytics.settlementNet' | t }}: {{ p.netPositionOnSoldOil }} €
                  </strong>
                </div>
              }
            }
          </mat-card-content>
        </mat-card>
      }
    </div>
  `,
  styles: [`
    .stack { display: flex; flex-direction: column; gap: 18px; }
    .stack-sm { display: flex; flex-direction: column; gap: 10px; }
    .top-row { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
    .top-row h1 { margin: 0; font-weight: 500; }
    .controls { display: flex; flex-wrap: wrap; gap: 12px; }
    .wage-field { width: 280px; }
    .muted { color: #566454; font-size: 13px; margin: 0; }
    .hints { margin: 0; padding-left: 20px; font-size: 14px; color: #6a4b00; }
    .kpi-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
    .kpi { background: #fff; border: 1px solid #d7e1d4; border-radius: 10px; padding: 14px 16px; display: flex; flex-direction: column; gap: 4px; }
    .kpi .label { font-size: 12px; color: #546352; }
    .kpi strong { font-size: 20px; color: #1d3b20; }
    .neg { color: #b71c1c !important; }
    .sub { font-size: 13px; color: #566454; }
    .bar-row { display: grid; grid-template-columns: 200px 1fr 150px; align-items: center; gap: 10px; }
    .bar-label { font-size: 13px; }
    .bar-track { background: #e8efe5; border-radius: 6px; height: 14px; overflow: hidden; }
    .bar-fill { background: #66a06a; height: 100%; }
    .bar-fill.oil { background: #b0a02a; }
    .bar-value { font-size: 13px; text-align: right; display: inline-flex; align-items: center; justify-content: flex-end; gap: 4px; }
    .field-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 14px; }
    .fields-section-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
    .fields-section-head h2 { margin: 0; }
    .metric-list { display: flex; flex-direction: column; gap: 4px; font-size: 14px; }
    .hint-small { font-style: italic; }
    .alt-banner { display: flex; align-items: center; gap: 8px; background: #fffbeb; border: 1px solid #f7de9c; color: #7c4d00; padding: 10px 12px; border-radius: 6px; }
    .warn-banner { background: #fdf2f2; border: 1px solid #f5c2c2; color: #9e1c1c; padding: 10px 12px; border-radius: 6px; }
    .swing { font-size: 18px; height: 18px; width: 18px; color: #c77800; }
    .party-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 14px; background: #fff; border: 1px solid #dce5d9; border-radius: 8px; }
    @media (max-width: 700px) { .bar-row { grid-template-columns: 1fr; } .bar-value { text-align: left; } }
  `]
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
