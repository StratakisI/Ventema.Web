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
  templateUrl: './season-workspace.component.html',
  styleUrl: './season-workspace.component.scss'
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
