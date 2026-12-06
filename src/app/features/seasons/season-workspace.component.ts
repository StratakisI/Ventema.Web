import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { AuthService } from '../../core/auth/auth.service';
import { FieldsService } from '../../core/services/fields.service';
import { SeasonsService } from '../../core/services/seasons.service';
import {
  FieldAccessRole,
  FieldSummaryDto,
  FieldWeatherAdvisoryLevel
} from '../../core/models/field.models';
import {
  ExtractionTemperatureClass,
  FieldPlanStatus,
  HarvestContainerType,
  HarvestSeasonDto,
  MillAllocationMode,
  MillPaymentMethod,
  OilQualityGrade,
  SeasonCareOverviewDto,
  SeasonFieldPlanDto,
  SeasonHarvestOverviewDto,
  SeasonMillDto,
  SeasonMillOverviewDto,
  SeasonSalesOverviewDto,
  SeasonWaterOverviewDto
} from '../../core/models/season.models';
import {
  SeasonCarePanelComponent,
  SeasonSalesPanelComponent,
  SeasonWaterPanelComponent
} from './season-care-water-sales.components';
import { oilKgToLiters, oilKgToTins } from '../../shared/utils/olive-units';
import { decimalValidator, parseLocalizedDecimal } from '../../shared/utils/decimal-input';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-season-workspace',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    SeasonCarePanelComponent,
    SeasonWaterPanelComponent,
    SeasonSalesPanelComponent,
    TranslatePipe
  ],
  template: `
    <div class="page-container stack">
      <!-- Header & Season Selector -->
      <div class="season-bar">
        <div>
          <h1>{{ 'season.title' | t }}</h1>
        </div>

        <div class="season-controls">
          @if (seasons().length > 0) {
            <mat-form-field appearance="outline" subscriptSizing="dynamic">
              <mat-label>{{ 'season.selectSeason' | t }}</mat-label>
              <mat-select [value]="activeSeasonId()" (selectionChange)="selectSeason($event.value)">
                @for (s of seasons(); track s.id) {
                  <mat-option [value]="s.id">{{ s.name }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          }

          <form [formGroup]="newSeasonForm" (ngSubmit)="createSeason()" class="new-season-inline">
            <mat-form-field appearance="outline" subscriptSizing="dynamic" class="year-field">
              <mat-label>{{ 'season.newSeasonYear' | t }}</mat-label>
              <input matInput type="number" formControlName="startYear" />
            </mat-form-field>
            <button mat-stroked-button type="submit" [disabled]="newSeasonForm.invalid">
              <mat-icon>add</mat-icon> {{ 'season.createSeasonBtn' | t }}
            </button>
          </form>
        </div>
      </div>

      @if (!activeSeasonId()) {
        <mat-card appearance="outlined" class="empty-card">
          <mat-card-content>{{ 'season.noSeasons' | t }}</mat-card-content>
        </mat-card>
      } @else {
        <!-- Season KPI Strip -->
        <div class="kpi-strip">
          <div class="kpi-card">
            <span class="label">{{ 'season.kpiOlivesHarvested' | t }}</span>
            <strong>{{ harvestOverview()?.totalEstimatedKg ?? 0 }} kg</strong>
            <span class="sub">{{ harvestOverview()?.totalSacks ?? 0 }} {{ 'season.containerSack' | t }}</span>
          </div>

          <div class="kpi-card">
            <span class="label">{{ 'season.kpiNetOil' | t }}</span>
            <strong>{{ millOverview()?.totalNetOilKg ?? 0 }} kg</strong>
            <span class="sub">
              {{ millOverview()?.totalNetOilLiters ?? 0 }} L •
              {{ millOverview()?.totalNetOilTins ?? 0 }} {{ 'season.tinsUnit' | t }}
            </span>
          </div>

          <div class="kpi-card">
            <span class="label">{{ 'season.kpiAvgYield' | t }}</span>
            <strong>{{ millOverview()?.averageYieldPercent ?? 0 }}%</strong>
          </div>

          <div class="kpi-card">
            <span class="label">{{ 'season.kpiTotalExpenses' | t }}</span>
            <strong>{{ totalSeasonCashCosts() }} €</strong>
          </div>

          <div class="kpi-card">
            <span class="label">{{ 'season.kpiSalesRevenue' | t }}</span>
            <strong>{{ salesOverview()?.totalRevenueNet ?? 0 }} €</strong>
            <span class="sub">
              {{ 'season.kpiRemainingOil' | t }}: {{ salesOverview()?.remainingUnsoldOilKg ?? (millOverview()?.totalNetOilKg ?? 0) }} kg
            </span>
          </div>
        </div>

        <!-- Workspace Tabs -->
        <mat-tab-group
          [selectedIndex]="selectedTabIndex()"
          (selectedIndexChange)="selectedTabIndex.set($event)"
          animationDuration="150ms">

          <!-- TAB 1: WEATHER-AWARE HARVEST PLANNER -->
          <mat-tab [label]="'season.tabPlanner' | t">
            <div class="tab-body stack">
              @if (editableFields().length > 0) {
                <mat-card appearance="outlined">
                  <mat-card-header>
                    <mat-card-title>{{ 'season.planAddField' | t }}</mat-card-title>
                  </mat-card-header>
                  <mat-card-content>
                    <form [formGroup]="planForm" (ngSubmit)="saveFieldPlan()" class="inline-grid">
                      <mat-form-field appearance="outline">
                        <mat-label>{{ 'season.planField' | t }}</mat-label>
                        <mat-select formControlName="fieldId">
                          @for (f of editableFields(); track f.id) {
                            <mat-option [value]="f.id">{{ f.name }}</mat-option>
                          }
                        </mat-select>
                      </mat-form-field>

                      <mat-form-field appearance="outline">
                        <mat-label>{{ 'season.planEstimatedSacks' | t }}</mat-label>
                        <input matInput type="number" formControlName="estimatedSacks" />
                      </mat-form-field>

                      <mat-form-field appearance="outline">
                        <mat-label>{{ 'season.planStatus' | t }}</mat-label>
                        <mat-select formControlName="status">
                          <mat-option [value]="PlanStatus.Planned">{{ 'season.statusPlanned' | t }}</mat-option>
                          <mat-option [value]="PlanStatus.InProgress">{{ 'season.statusInProgress' | t }}</mat-option>
                          <mat-option [value]="PlanStatus.Paused">{{ 'season.statusPaused' | t }}</mat-option>
                          <mat-option [value]="PlanStatus.Completed">{{ 'season.statusCompleted' | t }}</mat-option>
                        </mat-select>
                      </mat-form-field>

                      <button mat-flat-button type="submit" [disabled]="planForm.invalid">
                        {{ 'common.save' | t }}
                      </button>
                    </form>
                  </mat-card-content>
                </mat-card>
              }

              <div class="stack">
                @for (p of plannerItems(); track p.id; let idx = $index) {
                  <mat-card appearance="outlined" class="plan-card">
                    <mat-card-content class="plan-row">
                      <div class="order-controls">
                        <span class="order-badge">#{{ idx + 1 }}</span>
                        <button mat-icon-button type="button" [disabled]="idx === 0" (click)="movePlan(idx, -1)">
                          <mat-icon>arrow_upward</mat-icon>
                        </button>
                        <button
                          mat-icon-button
                          type="button"
                          [disabled]="idx === plannerItems().length - 1"
                          (click)="movePlan(idx, 1)">
                          <mat-icon>arrow_downward</mat-icon>
                        </button>
                      </div>

                      <div class="plan-main">
                        <div class="plan-title-line">
                          <strong>{{ p.fieldName }}</strong>
                          <mat-chip-set>
                            <mat-chip>{{ planStatusKey(p.status) | t }}</mat-chip>
                            <mat-chip>
                              {{ p.loggedSacksCount }}
                              @if (p.estimatedSacks) { / {{ p.estimatedSacks }} }
                              {{ 'season.containerSack' | t }} • {{ p.loggedTotalOlivesKg }} kg ({{ p.distinctHarvestDays }} {{ 'season.daysLabel' | t }})
                            </mat-chip>
                          </mat-chip-set>
                        </div>

                        <div
                          class="wx-line"
                          [class.wx-danger]="p.weatherAdvisoryLevel === Advisory.HighRainOrMudTrapRisk"
                          [class.wx-warn]="p.weatherAdvisoryLevel === Advisory.CautionWetAccess">
                          {{ ('fields.advisory_' + p.weatherAdvisoryCode) | t }}
                        </div>

                        @if (p.suggestWeatherSwap) {
                          <div class="swap-hint">
                            <mat-icon>swap_vert</mat-icon>
                            <span>{{ 'season.swapAlert' | t }}</span>
                          </div>
                        }
                      </div>

                      <div class="plan-actions">
                        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="status-mini">
                          <mat-select
                            [value]="p.status"
                            (selectionChange)="changePlanStatus(p, $event.value)">
                            <mat-option [value]="PlanStatus.Planned">{{ 'season.statusPlanned' | t }}</mat-option>
                            <mat-option [value]="PlanStatus.InProgress">{{ 'season.statusInProgress' | t }}</mat-option>
                            <mat-option [value]="PlanStatus.Paused">{{ 'season.statusPaused' | t }}</mat-option>
                            <mat-option [value]="PlanStatus.Completed">{{ 'season.statusCompleted' | t }}</mat-option>
                          </mat-select>
                        </mat-form-field>

                        <button mat-flat-button type="button" (click)="jumpToHarvestLog(p.fieldId)">
                          <mat-icon>edit_calendar</mat-icon> {{ 'season.logHereBtn' | t }}
                        </button>

                        <button mat-icon-button color="warn" type="button" (click)="removePlan(p.id)">
                          <mat-icon>delete</mat-icon>
                        </button>
                      </div>
                    </mat-card-content>
                  </mat-card>
                }
              </div>
            </div>
          </mat-tab>

          <!-- TAB 2: GRANULAR HARVEST ENTRIES (DATE + FIELD + CREW) -->
          <mat-tab [label]="'season.tabHarvests' | t">
            <div class="tab-body stack">
              @if (editableFields().length > 0) {
                <mat-card appearance="outlined">
                  <mat-card-header>
                    <mat-card-title>{{ 'season.harvestFormTitle' | t }}</mat-card-title>
                  </mat-card-header>
                  <mat-card-content>
                    <form [formGroup]="harvestForm" (ngSubmit)="submitHarvestLog()" class="stack-form">
                      <div class="inline-grid">
                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'season.harvestDate' | t }}</mat-label>
                          <input matInput type="date" formControlName="harvestDate" />
                        </mat-form-field>

                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'season.planField' | t }}</mat-label>
                          <mat-select formControlName="fieldId">
                            @for (f of editableFields(); track f.id) {
                              <mat-option [value]="f.id">{{ f.name }}</mat-option>
                            }
                          </mat-select>
                        </mat-form-field>

                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'season.crewName' | t }}</mat-label>
                          <input matInput formControlName="crewName" />
                        </mat-form-field>
                      </div>

                      <div class="inline-grid">
                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'season.containerType' | t }}</mat-label>
                          <mat-select formControlName="containerType" (selectionChange)="onContainerTypeChanged($event.value)">
                            <mat-option [value]="Container.Sack">{{ 'season.containerSack' | t }}</mat-option>
                            <mat-option [value]="Container.CrateBasket">{{ 'season.containerCrate' | t }}</mat-option>
                            <mat-option [value]="Container.Trailer">{{ 'season.containerTrailer' | t }}</mat-option>
                          </mat-select>
                        </mat-form-field>

                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'season.containerCount' | t }}</mat-label>
                          <input matInput type="text" inputmode="decimal" formControlName="containerCount" (input)="recomputeHarvestKg()" />
                        </mat-form-field>

                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'season.unitWeightKg' | t }}</mat-label>
                          <input matInput type="text" inputmode="decimal" formControlName="unitWeightKg" (input)="recomputeHarvestKg()" />
                        </mat-form-field>

                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'season.estimatedTotalKg' | t }}</mat-label>
                          <input matInput type="text" inputmode="decimal" formControlName="estimatedTotalKg" />
                        </mat-form-field>
                      </div>

                      <div class="inline-grid">
                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'season.workersCount' | t }}</mat-label>
                          <input matInput type="number" formControlName="workersCount" />
                        </mat-form-field>

                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'season.unpaidFamilyDays' | t }}</mat-label>
                          <input matInput type="text" inputmode="decimal" formControlName="unpaidFamilyWorkerDays" />
                        </mat-form-field>

                        <div class="checkbox-center">
                          <mat-checkbox formControlName="hasPaidWorkers">{{ 'season.hasPaidWorkers' | t }}</mat-checkbox>
                        </div>
                      </div>

                      @if (harvestForm.controls.hasPaidWorkers.value) {
                        <div class="inline-grid">
                          <mat-form-field appearance="outline">
                            <mat-label>{{ 'season.paidWorkerDays' | t }}</mat-label>
                            <input matInput type="text" inputmode="decimal" formControlName="paidWorkerDays" />
                          </mat-form-field>

                          <mat-form-field appearance="outline">
                            <mat-label>{{ 'season.laborTotalCost' | t }}</mat-label>
                            <input matInput type="text" inputmode="decimal" formControlName="laborTotalCost" />
                          </mat-form-field>
                        </div>
                      }

                      <div class="right-align">
                        <button mat-flat-button type="submit" [disabled]="harvestForm.invalid">
                          {{ 'season.addHarvestBtn' | t }}
                        </button>
                      </div>
                    </form>
                  </mat-card-content>
                </mat-card>
              }

              <!-- Per-Field Rollups -->
              @if ((harvestOverview()?.byField?.length ?? 0) > 0) {
                <h3>{{ 'season.fieldRollupTitle' | t }}</h3>
                <div class="rollup-grid">
                  @for (r of harvestOverview()!.byField; track r.fieldId) {
                    <mat-card appearance="outlined">
                      <mat-card-content>
                        <strong>{{ r.fieldName }}</strong>
                        <div class="sub">
                          {{ r.totalEstimatedKg }} kg •
                          {{ r.totalSacks }} {{ 'season.containerSack' | t }} •
                          {{ r.distinctDays }} {{ 'season.daysLabel' | t }} •
                          {{ r.totalLaborCost }} €
                        </div>
                      </mat-card-content>
                    </mat-card>
                  }
                </div>
              }

              <!-- Chronological Entries -->
              <h3>{{ 'season.entriesHistoryTitle' | t }}</h3>
              <div class="stack">
                @for (entry of harvestOverview()?.entries ?? []; track entry.id) {
                  <div class="log-row">
                    <div>
                      <strong>{{ entry.harvestDate }}</strong> — <strong>{{ entry.fieldName }}</strong>
                      @if (entry.crewName) { <span> ({{ entry.crewName }})</span> }
                      <div class="sub">
                        {{ entry.containerCount }} {{ containerKey(entry.containerType) | t }}
                        @if (entry.estimatedTotalKg) { • <strong>{{ entry.estimatedTotalKg }} kg</strong> }
                        @if (entry.hasPaidWorkers && entry.laborTotalCost) {
                          • {{ entry.paidWorkerDays }} μεροκ. ({{ entry.laborTotalCost }} €)
                        }
                      </div>
                    </div>
                    <button mat-icon-button color="warn" type="button" (click)="deleteHarvestLog(entry.id)">
                      <mat-icon>delete</mat-icon>
                    </button>
                  </div>
                }
              </div>
            </div>
          </mat-tab>

          <!-- TAB 3: OLIVE MILL BATCHES (ΕΛΑΙΟΤΡΙΒΕΙΟ) -->
          <mat-tab [label]="'season.tabMill' | t">
            <div class="tab-body stack">
              <!-- Saved Season Mills (Tariffs) -->
              <mat-card appearance="outlined">
                <mat-card-header>
                  <mat-card-title>{{ 'season.savedMillsTitle' | t }}</mat-card-title>
                  <mat-card-subtitle>{{ 'season.savedMillsSubtitle' | t }}</mat-card-subtitle>
                </mat-card-header>
                <mat-card-content class="stack-form">
                  <form [formGroup]="savedMillForm" (ngSubmit)="createSavedMill()" class="inline-grid">
                    <mat-form-field appearance="outline">
                      <mat-label>{{ 'season.millName' | t }}</mat-label>
                      <input matInput formControlName="name" />
                    </mat-form-field>

                    <mat-form-field appearance="outline">
                      <mat-label>{{ 'season.millLocation' | t }}</mat-label>
                      <input matInput formControlName="location" />
                    </mat-form-field>

                    <mat-form-field appearance="outline">
                      <mat-label>{{ 'season.paymentMethod' | t }}</mat-label>
                      <mat-select formControlName="defaultPaymentMethod">
                        <mat-option [value]="PayMethod.OilRetention">{{ 'season.payOil' | t }}</mat-option>
                        <mat-option [value]="PayMethod.Cash">{{ 'season.payCash' | t }}</mat-option>
                        <mat-option [value]="PayMethod.Mixed">{{ 'season.payMixed' | t }}</mat-option>
                      </mat-select>
                    </mat-form-field>

                    @if (savedMillForm.controls.defaultPaymentMethod.value !== PayMethod.Cash) {
                      <mat-form-field appearance="outline">
                        <mat-label>{{ 'season.retainedPercent' | t }}</mat-label>
                        <input matInput type="text" inputmode="decimal" formControlName="defaultRetainedPercent" />
                      </mat-form-field>
                    }

                    @if (savedMillForm.controls.defaultPaymentMethod.value !== PayMethod.OilRetention) {
                      <mat-form-field appearance="outline">
                        <mat-label>{{ 'season.cashRatePerKgOlives' | t }}</mat-label>
                        <input matInput type="text" inputmode="decimal" formControlName="defaultCashRatePerKgOlives" />
                      </mat-form-field>

                      <mat-form-field appearance="outline">
                        <mat-label>{{ 'season.vatRate' | t }}</mat-label>
                        <input matInput type="text" inputmode="decimal" formControlName="defaultCashVatRate" />
                      </mat-form-field>
                    }

                    <button mat-stroked-button type="submit" [disabled]="savedMillForm.invalid">
                      <mat-icon>add</mat-icon> {{ 'season.addSavedMillBtn' | t }}
                    </button>
                  </form>

                  @if (savedMills().length > 0) {
                    <div class="stack">
                      @for (m of savedMills(); track m.id) {
                        <div class="log-row">
                          <div>
                            <strong>{{ m.name }}</strong>
                            @if (m.location) { <span class="sub"> ({{ m.location }})</span> }
                            <div class="sub">
                              @if (m.defaultRetainedPercent !== null) { {{ m.defaultRetainedPercent }}% • }
                              @if (m.defaultCashRatePerKgOlives !== null) { {{ m.defaultCashRatePerKgOlives }} €/kg (+{{ m.defaultCashVatRate }}% ΦΠΑ) }
                            </div>
                          </div>
                          <button mat-icon-button color="warn" type="button" (click)="deleteSavedMill(m.id)">
                            <mat-icon>delete</mat-icon>
                          </button>
                        </div>
                      }
                    </div>
                  }
                </mat-card-content>
              </mat-card>

              <mat-card appearance="outlined">
                <mat-card-header>
                  <mat-card-title>{{ 'season.millFormTitle' | t }}</mat-card-title>
                </mat-card-header>
                <mat-card-content>
                  <form [formGroup]="millForm" (ngSubmit)="submitMillBatch()" class="stack-form">
                    <div class="inline-grid">
                      @if (savedMills().length > 0) {
                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'season.selectSavedMill' | t }}</mat-label>
                          <mat-select formControlName="seasonMillId" (selectionChange)="onSavedMillSelected($event.value)">
                            <mat-option [value]="null">{{ 'season.manualMillOption' | t }}</mat-option>
                            @for (m of savedMills(); track m.id) {
                              <mat-option [value]="m.id">{{ m.name }}</mat-option>
                            }
                          </mat-select>
                        </mat-form-field>
                      }

                      <mat-form-field appearance="outline">
                        <mat-label>{{ 'season.millDate' | t }}</mat-label>
                        <input matInput type="date" formControlName="millDate" />
                      </mat-form-field>

                      <mat-form-field appearance="outline">
                        <mat-label>{{ 'season.millName' | t }}</mat-label>
                        <input matInput formControlName="millName" />
                      </mat-form-field>

                      <mat-form-field appearance="outline">
                        <mat-label>{{ 'season.olivesWeightKg' | t }}</mat-label>
                        <input matInput type="text" inputmode="decimal" formControlName="olivesWeightKg" (input)="recomputeSavedMillCashFee()" />
                      </mat-form-field>

                      <mat-form-field appearance="outline">
                        <mat-label>{{ 'season.oilProducedKg' | t }}</mat-label>
                        <input matInput type="text" inputmode="decimal" formControlName="oilProducedKg" (input)="recomputeMillRetainedOil()" />
                        <mat-hint>{{ liveOilPreview() }}</mat-hint>
                      </mat-form-field>
                    </div>

                    <div class="inline-grid">
                      <mat-form-field appearance="outline">
                        <mat-label>{{ 'season.paymentMethod' | t }}</mat-label>
                        <mat-select formControlName="paymentMethod" (selectionChange)="onMillPaymentMethodChanged()">
                          <mat-option [value]="PayMethod.OilRetention">{{ 'season.payOil' | t }}</mat-option>
                          <mat-option [value]="PayMethod.Cash">{{ 'season.payCash' | t }}</mat-option>
                          <mat-option [value]="PayMethod.Mixed">{{ 'season.payMixed' | t }}</mat-option>
                        </mat-select>
                      </mat-form-field>

                      @if (millForm.controls.paymentMethod.value !== PayMethod.Cash) {
                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'season.retainedPercent' | t }}</mat-label>
                          <input matInput type="text" inputmode="decimal" formControlName="millRetainedPercent" (input)="recomputeMillRetainedOil()" />
                        </mat-form-field>

                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'season.retainedOilKg' | t }}</mat-label>
                          <input
                            matInput
                            type="text"
                            inputmode="decimal"
                            formControlName="millRetainedOilKg"
                            [readonly]="isMillRetainedOilLocked()" />
                        </mat-form-field>
                      }

                      @if (millForm.controls.paymentMethod.value !== PayMethod.OilRetention) {
                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'season.cashFeeNet' | t }}</mat-label>
                          <input matInput type="text" inputmode="decimal" formControlName="millCashFeeNet" />
                        </mat-form-field>

                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'season.cashFeeVat' | t }}</mat-label>
                          <input matInput type="text" inputmode="decimal" formControlName="millCashVatAmount" />
                        </mat-form-field>
                      }
                    </div>

                    <div class="inline-grid">
                      <mat-form-field appearance="outline">
                        <mat-label>{{ 'season.qualityGrade' | t }}</mat-label>
                        <mat-select formControlName="qualityGrade">
                          <mat-option [value]="Quality.ExtraVirgin">{{ 'season.gradeExtraVirgin' | t }}</mat-option>
                          <mat-option [value]="Quality.Virgin">{{ 'season.gradeVirgin' | t }}</mat-option>
                          <mat-option [value]="Quality.Lampante">{{ 'season.gradeLampante' | t }}</mat-option>
                        </mat-select>
                      </mat-form-field>

                      <mat-form-field appearance="outline">
                        <mat-label>{{ 'season.acidityPercent' | t }}</mat-label>
                        <input matInput type="text" inputmode="decimal" formControlName="acidityPercent" />
                      </mat-form-field>

                      <mat-form-field appearance="outline">
                        <mat-label>{{ 'season.extractionTemp' | t }}</mat-label>
                        <mat-select formControlName="extractionTempClass">
                          <mat-option [value]="TempClass.ColdExtraction">{{ 'season.tempCold' | t }}</mat-option>
                          <mat-option [value]="TempClass.Standard">{{ 'season.tempStandard' | t }}</mat-option>
                        </mat-select>
                      </mat-form-field>

                      <mat-form-field appearance="outline">
                        <mat-label>{{ 'season.tempCelsius' | t }}</mat-label>
                        <input matInput type="number" step="0.5" formControlName="extractionTempCelsius" />
                      </mat-form-field>
                    </div>

                    <div class="inline-grid">
                      <mat-form-field appearance="outline">
                        <mat-label>{{ 'season.allocationMode' | t }}</mat-label>
                        <mat-select formControlName="allocationMode">
                          <mat-option [value]="AllocMode.SingleField">{{ 'season.allocSingle' | t }}</mat-option>
                          <mat-option [value]="AllocMode.ProportionalMultiField">{{ 'season.allocMulti' | t }}</mat-option>
                          <mat-option [value]="AllocMode.SeasonUnallocated">{{ 'season.allocSeason' | t }}</mat-option>
                        </mat-select>
                      </mat-form-field>

                      @if (millForm.controls.allocationMode.value === AllocMode.SingleField) {
                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'season.planField' | t }}</mat-label>
                          <mat-select formControlName="singleFieldId">
                            @for (f of editableFields(); track f.id) {
                              <mat-option [value]="f.id">{{ f.name }}</mat-option>
                            }
                          </mat-select>
                        </mat-form-field>
                      }

                      @if (millForm.controls.allocationMode.value === AllocMode.ProportionalMultiField) {
                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'season.selectFieldsMulti' | t }}</mat-label>
                          <mat-select formControlName="multiFieldIds" multiple>
                            @for (f of editableFields(); track f.id) {
                              <mat-option [value]="f.id">{{ f.name }}</mat-option>
                            }
                          </mat-select>
                        </mat-form-field>
                      }
                    </div>

                    <div class="right-align">
                      <button mat-flat-button type="submit" [disabled]="millForm.invalid">
                        {{ 'season.addMillBatchBtn' | t }}
                      </button>
                    </div>
                  </form>
                </mat-card-content>
              </mat-card>

              <h3>{{ 'season.millBatchesHistory' | t }}</h3>
              <div class="stack">
                @for (b of millOverview()?.batches ?? []; track b.id) {
                  <mat-card appearance="outlined">
                    <mat-card-content class="mill-batch-row">
                      <div class="mill-main">
                        <strong>{{ b.millDate }}</strong>
                        @if (b.millName) { • <strong>{{ b.millName }}</strong> }
                        <div class="sub">
                          {{ b.olivesWeightKg }} kg →
                          <strong>{{ b.oilProducedKg }} kg</strong> ({{ b.yieldPercent }}%) •
                          {{ 'season.kpiNetOil' | t }}:
                          <strong>{{ b.netOilReceivedKg }} kg</strong>
                          ({{ b.netOilReceivedLiters }} L / {{ b.netOilReceivedTins }} {{ 'season.tinsUnit' | t }})
                          @if (b.acidityPercent !== null) { • {{ 'season.acidityPercent' | t }}: {{ b.acidityPercent }}% }
                        </div>

                        @if (b.allocations.length > 0) {
                          <mat-chip-set class="alloc-chips">
                            @for (a of b.allocations; track a.id) {
                              <mat-chip>{{ a.fieldName }}: {{ a.allocatedNetOilKg }} kg ({{ a.sharePercent }}%)</mat-chip>
                            }
                          </mat-chip-set>
                        }
                      </div>

                      <button mat-icon-button color="warn" type="button" (click)="deleteMillBatch(b.id)">
                        <mat-icon>delete</mat-icon>
                      </button>
                    </mat-card-content>
                  </mat-card>
                }
              </div>
            </div>
          </mat-tab>

          <!-- TAB 4: OPTIONAL FIELD CARE & SOIL WORK -->
          <mat-tab [label]="'season.tabCare' | t">
            <div class="tab-body">
              <app-season-care-panel
                [seasonId]="activeSeasonId()!"
                [editableFields]="editableFields()"
                [overview]="careOverview()"
                (changed)="reloadSeasonData(activeSeasonId()!)">
              </app-season-care-panel>
            </div>
          </mat-tab>

          <!-- TAB 5: OPTIONAL IRRIGATION & RAINFALL LOGS -->
          <mat-tab [label]="'season.tabWater' | t">
            <div class="tab-body">
              <app-season-water-panel
                [seasonId]="activeSeasonId()!"
                [editableFields]="editableFields()"
                [overview]="waterOverview()"
                (changed)="reloadSeasonData(activeSeasonId()!)">
              </app-season-water-panel>
            </div>
          </mat-tab>

          <!-- TAB 6: OPTIONAL OIL SALES & VAT (ΦΠΑ) -->
          <mat-tab [label]="'season.tabSales' | t">
            <div class="tab-body">
              <app-season-sales-panel
                [seasonId]="activeSeasonId()!"
                [seasons]="seasons()"
                [editableFields]="editableFields()"
                [overview]="salesOverview()"
                (changed)="reloadSeasonData(activeSeasonId()!)">
              </app-season-sales-panel>
            </div>
          </mat-tab>
        </mat-tab-group>
      }
    </div>
  `,
  styles: [`
    .stack { display: flex; flex-direction: column; gap: 18px; }
    .season-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 14px;
    }
    .season-bar h1 { margin: 0; font-weight: 500; }
    .season-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
    .new-season-inline { display: flex; align-items: center; gap: 8px; }
    .year-field { width: 150px; }
    .empty-card { padding: 24px; text-align: center; }
    .kpi-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 12px;
    }
    .kpi-card {
      background: #ffffff;
      border: 1px solid #d7e1d4;
      border-radius: 10px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .kpi-card .label { font-size: 12px; color: #546352; }
    .kpi-card strong { font-size: 20px; color: #1d3b20; }
    .sub { font-size: 13px; color: #566454; }
    .tab-body { padding-top: 18px; }
    .inline-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 12px;
      align-items: center;
      margin-top: 8px;
    }
    .stack-form { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
    .right-align { display: flex; justify-content: flex-end; }
    .checkbox-center { display: flex; align-items: center; }
    .plan-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
    }
    .order-controls { display: flex; align-items: center; gap: 2px; }
    .order-badge {
      background: #234726;
      color: #fff;
      border-radius: 6px;
      padding: 4px 8px;
      font-weight: 600;
      margin-right: 4px;
    }
    .plan-main { flex: 1 1 320px; display: flex; flex-direction: column; gap: 6px; }
    .plan-title-line { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
    .wx-line { font-size: 13px; color: #2e5731; }
    .wx-line.wx-danger { color: #b71c1c; font-weight: 500; }
    .wx-line.wx-warn { color: #8d5800; }
    .swap-hint {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #fff3e0;
      color: #b71c1c;
      padding: 6px 10px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 500;
    }
    .plan-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
    .status-mini { width: 175px; }
    .rollup-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 12px;
    }
    .log-row, .mill-batch-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      background: #fff;
      border: 1px solid #dce5d9;
      border-radius: 8px;
    }
    .alloc-chips { margin-top: 8px; }
  `]
})
export class SeasonWorkspaceComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly fieldsService = inject(FieldsService);
  private readonly seasonsService = inject(SeasonsService);

  readonly PlanStatus = FieldPlanStatus;
  readonly Advisory = FieldWeatherAdvisoryLevel;
  readonly Container = HarvestContainerType;
  readonly PayMethod = MillPaymentMethod;
  readonly Quality = OilQualityGrade;
  readonly TempClass = ExtractionTemperatureClass;
  readonly AllocMode = MillAllocationMode;

  readonly seasons = signal<HarvestSeasonDto[]>([]);
  readonly activeSeasonId = signal<string | null>(null);
  readonly selectedTabIndex = signal(0);

  readonly allFields = signal<FieldSummaryDto[]>([]);
  readonly editableFields = computed(() =>
    this.allFields().filter(f => f.myRole >= FieldAccessRole.Editor)
  );

  readonly plannerItems = signal<SeasonFieldPlanDto[]>([]);
  readonly savedMills = signal<SeasonMillDto[]>([]);
  readonly harvestOverview = signal<SeasonHarvestOverviewDto | null>(null);
  readonly millOverview = signal<SeasonMillOverviewDto | null>(null);
  readonly careOverview = signal<SeasonCareOverviewDto | null>(null);
  readonly waterOverview = signal<SeasonWaterOverviewDto | null>(null);
  readonly salesOverview = signal<SeasonSalesOverviewDto | null>(null);

  readonly totalSeasonCashCosts = computed(() => {
    const labor = this.harvestOverview()?.totalLaborCost ?? 0;
    const millCash = this.millOverview()?.totalMillCashFees ?? 0;
    const care = this.careOverview()?.totalGrossCost ?? 0;
    const water = this.waterOverview()?.totalIrrigationCost ?? 0;
    return Math.round((labor + millCash + care + water) * 100) / 100;
  });

  private readonly todayIso = new Date().toISOString().slice(0, 10);
  private readonly defaultSeasonYear =
    new Date().getMonth() >= 8 ? new Date().getFullYear() : new Date().getFullYear() - 1;

  readonly newSeasonForm = this.fb.nonNullable.group({
    startYear: [this.defaultSeasonYear, [Validators.required, Validators.min(1980), Validators.max(2100)]]
  });

  readonly planForm = this.fb.group({
    fieldId: ['', [Validators.required]],
    estimatedSacks: [null as number | null],
    status: [FieldPlanStatus.Planned, [Validators.required]]
  });

  readonly harvestForm = this.fb.group({
    harvestDate: [this.todayIso, [Validators.required]],
    fieldId: ['', [Validators.required]],
    crewName: [''],
    containerType: [HarvestContainerType.Sack, [Validators.required]],
    containerCount: ['10' as string | number, [decimalValidator({ required: true, min: 0.1, max: 100000 })]],
    unitWeightKg: [45 as string | number | null, [decimalValidator({ min: 0.1, max: 50000 })]],
    estimatedTotalKg: [450 as string | number | null, [decimalValidator({ min: 0.1, max: 5000000 })]],
    workersCount: [null as number | null],
    hasPaidWorkers: [false],
    paidWorkerDays: [null as string | number | null, [decimalValidator({ min: 0, max: 2000 })]],
    laborTotalCost: [null as string | number | null, [decimalValidator({ min: 0, max: 1000000 })]],
    unpaidFamilyWorkerDays: [null as string | number | null, [decimalValidator({ min: 0, max: 2000 })]]
  });

  readonly savedMillForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    location: [''],
    defaultPaymentMethod: [MillPaymentMethod.OilRetention, [Validators.required]],
    defaultRetainedPercent: ['10' as string | number | null, [decimalValidator({ min: 0, max: 100 })]],
    defaultCashRatePerKgOlives: [null as string | number | null, [decimalValidator({ min: 0, max: 50, maxDecimals: 4 })]],
    defaultCashVatRate: ['13' as string | number, [decimalValidator({ min: 0, max: 100 })]],
    defaultExtractionTempClass: [ExtractionTemperatureClass.ColdExtraction]
  });

  readonly millForm = this.fb.group({
    seasonMillId: [null as string | null],
    millDate: [this.todayIso, [Validators.required]],
    millName: [''],
    olivesWeightKg: ['1000' as string | number, [decimalValidator({ required: true, min: 1, max: 5000000 })]],
    oilProducedKg: ['200' as string | number, [decimalValidator({ required: true, min: 0.5, max: 5000000 })]],
    paymentMethod: [MillPaymentMethod.OilRetention, [Validators.required]],
    millRetainedPercent: ['10' as string | number | null, [decimalValidator({ min: 0, max: 100 })]],
    millRetainedOilKg: ['20' as string | number, [decimalValidator({ min: 0, max: 5000000 })]],
    millCashFeeNet: ['0' as string | number, [decimalValidator({ min: 0, max: 1000000 })]],
    millCashVatAmount: ['0' as string | number, [decimalValidator({ min: 0, max: 1000000 })]],
    qualityGrade: [OilQualityGrade.ExtraVirgin, [Validators.required]],
    acidityPercent: ['0.35' as string | number | null, [decimalValidator({ min: 0, max: 20 })]],
    extractionTempClass: [ExtractionTemperatureClass.ColdExtraction, [Validators.required]],
    extractionTempCelsius: [null as number | null],
    allocationMode: [MillAllocationMode.SingleField, [Validators.required]],
    singleFieldId: [''],
    multiFieldIds: [[] as string[]]
  });

  ngOnInit(): void {
    const sackPreset = this.auth.currentUser()?.defaultSackWeightKg ?? 45;
    this.harvestForm.patchValue({
      unitWeightKg: sackPreset,
      estimatedTotalKg: 10 * sackPreset
    });

    this.fieldsService.getMyFields().subscribe(fields => {
      this.allFields.set(fields);
      const firstEditable = fields.find(f => f.myRole >= FieldAccessRole.Editor);
      if (firstEditable) {
        this.planForm.controls.fieldId.setValue(firstEditable.id);
        this.harvestForm.controls.fieldId.setValue(firstEditable.id);
        this.millForm.controls.singleFieldId.setValue(firstEditable.id);
      }
    });

    this.seasonsService.getSeasons().subscribe(list => {
      this.seasons.set(list);
      if (list.length > 0) {
        this.selectSeason(list[0].id);
      }
    });
  }

  selectSeason(seasonId: string): void {
    this.activeSeasonId.set(seasonId);
    this.reloadSeasonData(seasonId);
  }

  reloadSeasonData(seasonId: string): void {
    this.seasonsService.getPlanner(seasonId, true).subscribe(plans => {
      this.plannerItems.set(plans);
      const activePlan = plans.find(p => p.status === FieldPlanStatus.InProgress) ?? plans[0];
      if (activePlan) {
        this.harvestForm.controls.fieldId.setValue(activePlan.fieldId);
      }
    });

    this.seasonsService.getHarvestLogs(seasonId).subscribe(ov => this.harvestOverview.set(ov));
    this.seasonsService.getMills(seasonId).subscribe(list => this.savedMills.set(list));
    this.seasonsService.getMillBatches(seasonId).subscribe(ov => this.millOverview.set(ov));
    this.seasonsService.getCareLogs(seasonId).subscribe(ov => this.careOverview.set(ov));
    this.seasonsService.getWaterLogs(seasonId).subscribe(ov => this.waterOverview.set(ov));
    this.seasonsService.getSales(seasonId).subscribe(ov => this.salesOverview.set(ov));
  }

  createSeason(): void {
    if (this.newSeasonForm.invalid) return;
    const { startYear } = this.newSeasonForm.getRawValue();
    this.seasonsService.createSeason(startYear).subscribe(created => {
      this.seasons.update(prev => [created, ...prev]);
      this.selectSeason(created.id);
    });
  }

  saveFieldPlan(): void {
    const seasonId = this.activeSeasonId();
    if (!seasonId || this.planForm.invalid) return;
    const raw = this.planForm.getRawValue();

    this.seasonsService
      .upsertFieldPlan(seasonId, {
        fieldId: raw.fieldId!,
        status: raw.status ?? FieldPlanStatus.Planned,
        estimatedSacks: raw.estimatedSacks
      })
      .subscribe(() => this.reloadSeasonData(seasonId));
  }

  changePlanStatus(plan: SeasonFieldPlanDto, status: FieldPlanStatus): void {
    const seasonId = this.activeSeasonId();
    if (!seasonId) return;
    this.seasonsService
      .upsertFieldPlan(seasonId, {
        fieldId: plan.fieldId,
        status,
        plannedStartDate: plan.plannedStartDate,
        estimatedSacks: plan.estimatedSacks,
        notes: plan.notes
      })
      .subscribe(() => this.reloadSeasonData(seasonId));
  }

  movePlan(index: number, delta: -1 | 1): void {
    const seasonId = this.activeSeasonId();
    if (!seasonId) return;
    const items = [...this.plannerItems()];
    const target = index + delta;
    if (target < 0 || target >= items.length) return;

    [items[index], items[target]] = [items[target], items[index]];
    this.seasonsService
      .reorderPlanner(seasonId, items.map(i => i.id))
      .subscribe(updated => this.plannerItems.set(updated));
  }

  removePlan(planId: string): void {
    const seasonId = this.activeSeasonId();
    if (!seasonId) return;
    this.seasonsService.removeFieldPlan(seasonId, planId).subscribe(() => this.reloadSeasonData(seasonId));
  }

  jumpToHarvestLog(fieldId: string): void {
    this.harvestForm.controls.fieldId.setValue(fieldId);
    this.selectedTabIndex.set(1);
  }

  onContainerTypeChanged(type: HarvestContainerType): void {
    const user = this.auth.currentUser();
    if (type === HarvestContainerType.Sack) {
      this.harvestForm.controls.unitWeightKg.setValue(user?.defaultSackWeightKg ?? 45);
    } else if (type === HarvestContainerType.CrateBasket) {
      this.harvestForm.controls.unitWeightKg.setValue(user?.defaultCrateWeightKg ?? 315);
    } else {
      this.harvestForm.controls.unitWeightKg.setValue(null);
    }
    this.recomputeHarvestKg();
  }

  recomputeHarvestKg(): void {
    const count = parseLocalizedDecimal(this.harvestForm.controls.containerCount.value) ?? 0;
    const unitKg = parseLocalizedDecimal(this.harvestForm.controls.unitWeightKg.value);
    if (count > 0 && unitKg && unitKg > 0) {
      this.harvestForm.controls.estimatedTotalKg.setValue(Math.round(count * unitKg * 100) / 100);
    }
  }

  submitHarvestLog(): void {
    const seasonId = this.activeSeasonId();
    if (!seasonId || this.harvestForm.invalid) return;
    const raw = this.harvestForm.getRawValue();

    this.seasonsService
      .createHarvestLog(seasonId, {
        fieldId: raw.fieldId!,
        harvestDate: raw.harvestDate!,
        crewName: raw.crewName || null,
        containerType: raw.containerType ?? HarvestContainerType.Sack,
        containerCount: parseLocalizedDecimal(raw.containerCount) ?? 0,
        unitWeightKg: parseLocalizedDecimal(raw.unitWeightKg),
        estimatedTotalKg: parseLocalizedDecimal(raw.estimatedTotalKg),
        daysCount: 1,
        workersCount: raw.workersCount,
        hasPaidWorkers: !!raw.hasPaidWorkers,
        paidWorkerDays: parseLocalizedDecimal(raw.paidWorkerDays),
        laborTotalCost: parseLocalizedDecimal(raw.laborTotalCost),
        unpaidFamilyWorkerDays: parseLocalizedDecimal(raw.unpaidFamilyWorkerDays),
        notes: null
      })
      .subscribe(() => {
        this.harvestForm.patchValue({
          crewName: '',
          workersCount: null,
          hasPaidWorkers: false,
          paidWorkerDays: null,
          laborTotalCost: null,
          unpaidFamilyWorkerDays: null
        });
        this.harvestForm.markAsPristine();
        this.harvestForm.markAsUntouched();
        this.reloadSeasonData(seasonId);
      });
  }

  deleteHarvestLog(logId: string): void {
    const seasonId = this.activeSeasonId();
    if (!seasonId) return;
    this.seasonsService.deleteHarvestLog(seasonId, logId).subscribe(() => this.reloadSeasonData(seasonId));
  }

  liveOilPreview(): string {
    const olives = parseLocalizedDecimal(this.millForm.controls.olivesWeightKg.value) ?? 0;
    const oil = parseLocalizedDecimal(this.millForm.controls.oilProducedKg.value) ?? 0;
    if (oil <= 0) return '';
    const yieldPct = olives > 0 ? Math.round((oil / olives) * 10000) / 100 : 0;
    return `${oilKgToLiters(oil)} L • ${oilKgToTins(oil)} tins • ${yieldPct}%`;
  }

  isMillRetainedOilLocked(): boolean {
    const method = this.millForm.controls.paymentMethod.value;
    const pct = parseLocalizedDecimal(this.millForm.controls.millRetainedPercent.value);
    return method === MillPaymentMethod.OilRetention || (method === MillPaymentMethod.Mixed && pct !== null && pct > 0);
  }

  onMillPaymentMethodChanged(): void {
    const method = this.millForm.controls.paymentMethod.value;
    if (method === MillPaymentMethod.OilRetention && !this.millForm.controls.millRetainedPercent.value) {
      this.millForm.controls.millRetainedPercent.setValue(10);
    }
    this.recomputeMillRetainedOil();
  }

  recomputeMillRetainedOil(): void {
    const oil = parseLocalizedDecimal(this.millForm.controls.oilProducedKg.value) ?? 0;
    const pct = parseLocalizedDecimal(this.millForm.controls.millRetainedPercent.value);
    if (pct !== null && pct >= 0 && oil > 0) {
      const retained = Math.round(oil * (pct / 100) * 100) / 100;
      this.millForm.controls.millRetainedOilKg.setValue(retained);
    }
  }

  createSavedMill(): void {
    const seasonId = this.activeSeasonId();
    if (!seasonId || this.savedMillForm.invalid) return;
    const raw = this.savedMillForm.getRawValue();

    this.seasonsService
      .createMill(seasonId, {
        name: raw.name ?? '',
        location: raw.location || null,
        defaultPaymentMethod: raw.defaultPaymentMethod ?? MillPaymentMethod.OilRetention,
        defaultRetainedPercent: parseLocalizedDecimal(raw.defaultRetainedPercent),
        defaultCashRatePerKgOlives: parseLocalizedDecimal(raw.defaultCashRatePerKgOlives),
        defaultCashVatRate: parseLocalizedDecimal(raw.defaultCashVatRate) ?? 13,
        defaultExtractionTempClass: raw.defaultExtractionTempClass ?? ExtractionTemperatureClass.ColdExtraction,
        notes: null
      })
      .subscribe(() => {
        this.savedMillForm.reset({
          name: '',
          location: '',
          defaultPaymentMethod: MillPaymentMethod.OilRetention,
          defaultRetainedPercent: '10',
          defaultCashRatePerKgOlives: null,
          defaultCashVatRate: '13',
          defaultExtractionTempClass: ExtractionTemperatureClass.ColdExtraction
        });
        this.reloadSeasonData(seasonId);
      });
  }

  deleteSavedMill(millId: string): void {
    const seasonId = this.activeSeasonId();
    if (!seasonId) return;
    this.seasonsService.deleteMill(seasonId, millId).subscribe(() => this.reloadSeasonData(seasonId));
  }

  onSavedMillSelected(millId: string | null): void {
    if (!millId) return;
    const mill = this.savedMills().find(m => m.id === millId);
    if (!mill) return;

    this.millForm.patchValue({
      millName: mill.name,
      paymentMethod: mill.defaultPaymentMethod,
      millRetainedPercent: mill.defaultRetainedPercent,
      extractionTempClass: mill.defaultExtractionTempClass
    });

    this.recomputeMillRetainedOil();
    this.recomputeSavedMillCashFee();
  }

  recomputeSavedMillCashFee(): void {
    const millId = this.millForm.controls.seasonMillId.value;
    if (!millId) return;
    const mill = this.savedMills().find(m => m.id === millId);
    if (!mill || !mill.defaultCashRatePerKgOlives) return;

    const olives = parseLocalizedDecimal(this.millForm.controls.olivesWeightKg.value) ?? 0;
    if (olives <= 0) return;

    const netFee = Math.round(olives * mill.defaultCashRatePerKgOlives * 100) / 100;
    const vatFee = Math.round(netFee * (mill.defaultCashVatRate / 100) * 100) / 100;
    this.millForm.patchValue({
      millCashFeeNet: netFee,
      millCashVatAmount: vatFee
    });
  }

  submitMillBatch(): void {
    const seasonId = this.activeSeasonId();
    if (!seasonId || this.millForm.invalid) return;
    const raw = this.millForm.getRawValue();

    let allocations: { fieldId: string }[] = [];
    if (raw.allocationMode === MillAllocationMode.SingleField && raw.singleFieldId) {
      allocations = [{ fieldId: raw.singleFieldId }];
    } else if (raw.allocationMode === MillAllocationMode.ProportionalMultiField) {
      allocations = (raw.multiFieldIds ?? []).map(id => ({ fieldId: id }));
      if (allocations.length < 2) return;
    }

    this.seasonsService
      .createMillBatch(seasonId, {
        seasonMillId: raw.seasonMillId,
        millDate: raw.millDate!,
        millName: raw.millName || null,
        olivesWeightKg: parseLocalizedDecimal(raw.olivesWeightKg) ?? 0,
        oilProducedKg: parseLocalizedDecimal(raw.oilProducedKg) ?? 0,
        paymentMethod: raw.paymentMethod ?? MillPaymentMethod.OilRetention,
        millRetainedPercent: parseLocalizedDecimal(raw.millRetainedPercent),
        millRetainedOilKg: parseLocalizedDecimal(raw.millRetainedOilKg) ?? 0,
        millCashFeeNet: parseLocalizedDecimal(raw.millCashFeeNet) ?? 0,
        millCashVatAmount: parseLocalizedDecimal(raw.millCashVatAmount) ?? 0,
        qualityGrade: raw.qualityGrade ?? OilQualityGrade.ExtraVirgin,
        acidityPercent: parseLocalizedDecimal(raw.acidityPercent),
        extractionTempClass: raw.extractionTempClass ?? ExtractionTemperatureClass.ColdExtraction,
        extractionTempCelsius: raw.extractionTempCelsius,
        allocationMode: raw.allocationMode ?? MillAllocationMode.SingleField,
        fieldAllocations: allocations,
        notes: null
      })
      .subscribe(() => {
        this.millForm.patchValue({
          olivesWeightKg: '',
          oilProducedKg: '',
          millRetainedOilKg: '0',
          millCashFeeNet: '0',
          millCashVatAmount: '0',
          acidityPercent: null,
          extractionTempCelsius: null
        });
        this.millForm.markAsPristine();
        this.millForm.markAsUntouched();
        this.reloadSeasonData(seasonId);
      });
  }

  deleteMillBatch(batchId: string): void {
    const seasonId = this.activeSeasonId();
    if (!seasonId) return;
    this.seasonsService.deleteMillBatch(seasonId, batchId).subscribe(() => this.reloadSeasonData(seasonId));
  }

  planStatusKey(status: FieldPlanStatus): string {
    switch (status) {
      case FieldPlanStatus.InProgress:
        return 'season.statusInProgress';
      case FieldPlanStatus.Paused:
        return 'season.statusPaused';
      case FieldPlanStatus.Completed:
        return 'season.statusCompleted';
      default:
        return 'season.statusPlanned';
    }
  }

  containerKey(type: HarvestContainerType): string {
    switch (type) {
      case HarvestContainerType.CrateBasket:
        return 'season.containerCrate';
      case HarvestContainerType.Trailer:
        return 'season.containerTrailer';
      default:
        return 'season.containerSack';
    }
  }
}
