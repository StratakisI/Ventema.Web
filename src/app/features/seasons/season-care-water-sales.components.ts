import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { AuthService } from '../../core/auth/auth.service';
import { SeasonsService } from '../../core/services/seasons.service';
import { FieldSummaryDto } from '../../core/models/field.models';
import {
  CareCategory,
  FieldOilObligationDto,
  HarvestSeasonDto,
  OilBuyerType,
  OilDistributionType,
  SeasonCareOverviewDto,
  SeasonSalesOverviewDto,
  SeasonWaterOverviewDto,
  TillageSubType,
  WaterSourceType
} from '../../core/models/season.models';
import { oilLitersToKg, STANDARD_TIN_WEIGHT_KG } from '../../shared/utils/olive-units';
import { decimalValidator, parseLocalizedDecimal } from '../../shared/utils/decimal-input';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-season-care-panel',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    TranslatePipe
  ],
  templateUrl: './season-care-panel.component.html',
  styleUrl: './season-care-panel.component.scss'
})
export class SeasonCarePanelComponent implements OnChanges {
  private readonly fb = inject(FormBuilder);
  private readonly seasonsService = inject(SeasonsService);

  @Input({ required: true }) seasonId!: string;
  @Input() editableFields: FieldSummaryDto[] = [];
  @Input() overview: SeasonCareOverviewDto | null = null;
  @Output() readonly changed = new EventEmitter<void>();

  readonly Category = CareCategory;
  readonly Tillage = TillageSubType;

  private readonly todayIso = new Date().toISOString().slice(0, 10);

  readonly form = this.fb.group({
    performedAt: [this.todayIso, [Validators.required]],
    fieldId: ['', [Validators.required]],
    category: [CareCategory.Fertilizer, [Validators.required]],
    tillageSubType: [TillageSubType.Kaliergitis],
    productName: [''],
    targetPestOrPurpose: [''],
    quantityApplied: [null as string | number | null, [decimalValidator({ min: 0.01, max: 1000000 })]],
    quantityUnit: ['kg'],
    laborDays: [null as string | number | null, [decimalValidator({ min: 0.01, max: 1000 })]],
    netCost: ['0' as string | number, [decimalValidator({ required: true, min: 0, max: 1000000 })]],
    vatRate: ['6' as string | number, [decimalValidator({ required: true, min: 0, max: 100 })]]
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['editableFields'] && this.editableFields.length > 0 && !this.form.controls.fieldId.value) {
      this.form.controls.fieldId.setValue(this.editableFields[0].id);
    }
  }

  submit(): void {
    if (this.form.invalid) return;
    const raw = this.form.getRawValue();
    this.seasonsService
      .createCareLog(this.seasonId, {
        fieldId: raw.fieldId!,
        category: raw.category ?? CareCategory.Fertilizer,
        performedAt: raw.performedAt!,
        tillageSubType: raw.tillageSubType ?? TillageSubType.None,
        productName: raw.productName || null,
        targetPestOrPurpose: raw.targetPestOrPurpose || null,
        quantityApplied: parseLocalizedDecimal(raw.quantityApplied),
        quantityUnit: raw.quantityUnit || null,
        laborDays: parseLocalizedDecimal(raw.laborDays),
        netCost: parseLocalizedDecimal(raw.netCost) ?? 0,
        vatRate: parseLocalizedDecimal(raw.vatRate) ?? 0,
        notes: null
      })
      .subscribe(() => {
        this.form.patchValue({
          productName: '',
          targetPestOrPurpose: '',
          quantityApplied: null,
          laborDays: null,
          netCost: '0'
        });
        this.form.markAsPristine();
        this.form.markAsUntouched();
        this.changed.emit();
      });
  }

  remove(id: string): void {
    this.seasonsService.deleteCareLog(this.seasonId, id).subscribe(() => this.changed.emit());
  }

  categoryKey(cat: CareCategory): string {
    switch (cat) {
      case CareCategory.Fertilizer: return 'season.catFertilizer';
      case CareCategory.PestSpray: return 'season.catPestSpray';
      case CareCategory.MechanicalTillage: return 'season.catTillage';
      case CareCategory.WeedSpray: return 'season.catWeedSpray';
      case CareCategory.Pruning: return 'season.catPruning';
      default: return 'season.catOther';
    }
  }

  tillageKey(sub: TillageSubType): string {
    switch (sub) {
      case TillageSubType.Orgoma: return 'season.tillageOrgoma';
      case TillageSubType.Kaliergitis: return 'season.tillageKaliergitis';
      case TillageSubType.Freza: return 'season.tillageFreza';
      case TillageSubType.Aletri: return 'season.tillageAletri';
      default: return 'season.tillageOther';
    }
  }
}

@Component({
  selector: 'app-season-water-panel',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    TranslatePipe
  ],
  templateUrl: './season-water-panel.component.html',
  styleUrl: './season-water-panel.component.scss'
})
export class SeasonWaterPanelComponent implements OnChanges {
  private readonly fb = inject(FormBuilder);
  private readonly seasonsService = inject(SeasonsService);

  @Input({ required: true }) seasonId!: string;
  @Input() editableFields: FieldSummaryDto[] = [];
  @Input() overview: SeasonWaterOverviewDto | null = null;
  @Output() readonly changed = new EventEmitter<void>();

  readonly Source = WaterSourceType;
  private readonly todayIso = new Date().toISOString().slice(0, 10);

  readonly form = this.fb.group({
    date: [this.todayIso, [Validators.required]],
    fieldId: ['', [Validators.required]],
    sourceType: [WaterSourceType.Irrigation, [Validators.required]],
    durationHours: ['4' as string | number | null, [decimalValidator({ min: 0.01, max: 720 })]],
    waterVolumeCubicMeters: [null as string | number | null, [decimalValidator({ min: 0.01, max: 1000000 })]],
    rainfallMm: [null as string | number | null, [decimalValidator({ min: 0.01, max: 2000 })]],
    cost: [null as string | number | null, [decimalValidator({ min: 0, max: 100000 })]],
    notes: ['']
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['editableFields'] && this.editableFields.length > 0 && !this.form.controls.fieldId.value) {
      this.form.controls.fieldId.setValue(this.editableFields[0].id);
    }
  }

  submit(): void {
    if (this.form.invalid) return;
    const raw = this.form.getRawValue();
    this.seasonsService
      .createWaterLog(this.seasonId, {
        fieldId: raw.fieldId!,
        sourceType: raw.sourceType ?? WaterSourceType.Irrigation,
        date: raw.date!,
        durationHours: parseLocalizedDecimal(raw.durationHours),
        waterVolumeCubicMeters: parseLocalizedDecimal(raw.waterVolumeCubicMeters),
        rainfallMm: parseLocalizedDecimal(raw.rainfallMm),
        cost: parseLocalizedDecimal(raw.cost),
        notes: raw.notes || null
      })
      .subscribe(() => {
        this.form.patchValue({
          waterVolumeCubicMeters: null,
          rainfallMm: null,
          cost: null,
          notes: ''
        });
        this.form.markAsPristine();
        this.form.markAsUntouched();
        this.changed.emit();
      });
  }

  remove(id: string): void {
    this.seasonsService.deleteWaterLog(this.seasonId, id).subscribe(() => this.changed.emit());
  }
}

@Component({
  selector: 'app-season-sales-panel',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    TranslatePipe
  ],
  templateUrl: './season-sales-panel.component.html',
  styleUrl: './season-sales-panel.component.scss'
})
export class SeasonSalesPanelComponent implements OnChanges {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly seasonsService = inject(SeasonsService);

  @Input({ required: true }) seasonId!: string;
  @Input() seasons: HarvestSeasonDto[] = [];
  @Input() editableFields: FieldSummaryDto[] = [];
  @Input() overview: SeasonSalesOverviewDto | null = null;
  @Output() readonly changed = new EventEmitter<void>();

  readonly Buyer = OilBuyerType;
  readonly DistType = OilDistributionType;
  private readonly todayIso = new Date().toISOString().slice(0, 10);
  readonly selectedStockOverview = signal<SeasonSalesOverviewDto | null>(null);

  readonly form = this.fb.group({
    saleSeasonId: ['', [Validators.required]],
    saleDate: [this.todayIso, [Validators.required]],
    buyerType: [OilBuyerType.Wholesale, [Validators.required]],
    buyerName: [''],
    fieldId: [null as string | null],
    unitMode: ['kg' as 'kg' | 'liters' | 'tins', [Validators.required]],
    quantityInput: ['100' as string | number, [decimalValidator({ required: true, min: 0.5, max: 5000000 })]],
    pricePerKgNet: ['7.5' as string | number, [decimalValidator({ required: true, min: 0, max: 500, maxDecimals: 3 })]],
    includesVat: [(this.auth.currentUser()?.suggestedVatRate ?? 0) > 0],
    vatRate: [this.auth.currentUser()?.suggestedVatRate ?? 13 as string | number, [decimalValidator({ min: 0, max: 100 })]]
  });

  readonly availableUnsoldKg = computed(() => {
    const active = this.selectedStockOverview() ?? this.overview;
    return active?.yourRemainingUnsoldOilKg ?? 0;
  });

  readonly availableUnsoldTins = computed(() => {
    const active = this.selectedStockOverview() ?? this.overview;
    return active?.yourRemainingUnsoldOilTins ?? 0;
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['seasonId'] && this.seasonId) {
      this.form.controls.saleSeasonId.setValue(this.seasonId);
      this.refreshSelectedStock();
    } else if (changes['overview'] && this.overview && this.form.controls.saleSeasonId.value === this.seasonId && !this.form.controls.fieldId.value) {
      this.selectedStockOverview.set(this.overview);
    }
  }

  refreshSelectedStock(): void {
    const targetSeasonId = this.form.controls.saleSeasonId.value || this.seasonId;
    if (!targetSeasonId) return;
    const fieldId = this.form.controls.fieldId.value || undefined;
    this.seasonsService.getSales(targetSeasonId, fieldId).subscribe(ov => this.selectedStockOverview.set(ov));
  }

  exceedsUnsoldOil(): boolean {
    return this.resolvedKg() > this.availableUnsoldKg();
  }

  resolvedKg(): number {
    const val = parseLocalizedDecimal(this.form.controls.quantityInput.value) ?? 0;
    const mode = this.form.controls.unitMode.value;
    if (mode === 'liters') return oilLitersToKg(val);
    if (mode === 'tins') return Math.round(val * STANDARD_TIN_WEIGHT_KG * 100) / 100;
    return Math.round(val * 100) / 100;
  }

  submit(): void {
    if (this.form.invalid || this.exceedsUnsoldOil()) return;
    const raw = this.form.getRawValue();
    const targetSeasonId = raw.saleSeasonId || this.seasonId;
    this.seasonsService
      .createSale(targetSeasonId, {
        saleDate: raw.saleDate!,
        quantityOilKg: this.resolvedKg(),
        pricePerKgNet: parseLocalizedDecimal(raw.pricePerKgNet) ?? 0,
        buyerType: raw.buyerType ?? OilBuyerType.Wholesale,
        buyerName: raw.buyerName || null,
        fieldId: raw.fieldId,
        includesVat: !!raw.includesVat,
        vatRate: raw.includesVat ? (parseLocalizedDecimal(raw.vatRate) ?? 0) : 0,
        notes: null
      })
      .subscribe(() => {
        this.form.patchValue({
          buyerName: '',
          quantityInput: ''
        });
        this.form.markAsPristine();
        this.form.markAsUntouched();
        this.refreshSelectedStock();
        this.changed.emit();
      });
  }

  remove(id: string): void {
    this.seasonsService.deleteSale(this.seasonId, id).subscribe(() => {
      this.refreshSelectedStock();
      this.changed.emit();
    });
  }

  markGiven(ob: FieldOilObligationDto): void {
    if (ob.pendingOilKg <= 0) return;
    this.seasonsService
      .createDistribution(this.seasonId, {
        fieldId: ob.fieldId,
        distributionType: ob.distributionType,
        deliveryDate: this.todayIso,
        quantityOilKg: ob.pendingOilKg,
        stakeholderId: ob.stakeholderId,
        recipientName: ob.defaultRecipientName
      })
      .subscribe(() => {
        this.refreshSelectedStock();
        this.changed.emit();
      });
  }

  removeDistribution(distributionId: string): void {
    this.seasonsService.deleteDistribution(this.seasonId, distributionId).subscribe(() => {
      this.refreshSelectedStock();
      this.changed.emit();
    });
  }
}
