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
  template: `
    <div class="stack">
      @if (editableFields.length > 0) {
        <mat-card appearance="outlined">
          <mat-card-header>
            <mat-card-title>{{ 'season.careFormTitle' | t }}</mat-card-title>
          </mat-card-header>
          <mat-card-content>
            <form [formGroup]="form" (ngSubmit)="submit()" class="stack-form">
              <div class="inline-grid">
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'season.performedAt' | t }}</mat-label>
                  <input matInput type="date" formControlName="performedAt" />
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>{{ 'season.planField' | t }}</mat-label>
                  <mat-select formControlName="fieldId">
                    @for (f of editableFields; track f.id) {
                      <mat-option [value]="f.id">{{ f.name }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>{{ 'season.careCategory' | t }}</mat-label>
                  <mat-select formControlName="category">
                    <mat-option [value]="Category.Fertilizer">{{ 'season.catFertilizer' | t }}</mat-option>
                    <mat-option [value]="Category.PestSpray">{{ 'season.catPestSpray' | t }}</mat-option>
                    <mat-option [value]="Category.MechanicalTillage">{{ 'season.catTillage' | t }}</mat-option>
                    <mat-option [value]="Category.WeedSpray">{{ 'season.catWeedSpray' | t }}</mat-option>
                    <mat-option [value]="Category.Pruning">{{ 'season.catPruning' | t }}</mat-option>
                    <mat-option [value]="Category.OtherExpense">{{ 'season.catOther' | t }}</mat-option>
                  </mat-select>
                </mat-form-field>

                @if (form.controls.category.value === Category.MechanicalTillage) {
                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'season.tillageSubType' | t }}</mat-label>
                    <mat-select formControlName="tillageSubType">
                      <mat-option [value]="Tillage.Orgoma">{{ 'season.tillageOrgoma' | t }}</mat-option>
                      <mat-option [value]="Tillage.Kaliergitis">{{ 'season.tillageKaliergitis' | t }}</mat-option>
                      <mat-option [value]="Tillage.Freza">{{ 'season.tillageFreza' | t }}</mat-option>
                      <mat-option [value]="Tillage.Aletri">{{ 'season.tillageAletri' | t }}</mat-option>
                      <mat-option [value]="Tillage.Other">{{ 'season.tillageOther' | t }}</mat-option>
                    </mat-select>
                  </mat-form-field>
                }
              </div>

              <div class="inline-grid">
                @if (
                  form.controls.category.value === Category.Fertilizer ||
                  form.controls.category.value === Category.PestSpray ||
                  form.controls.category.value === Category.WeedSpray
                ) {
                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'season.productName' | t }}</mat-label>
                    <input matInput formControlName="productName" />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'season.quantityApplied' | t }}</mat-label>
                    <input matInput type="number" step="0.5" formControlName="quantityApplied" />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'season.quantityUnit' | t }}</mat-label>
                    <input matInput formControlName="quantityUnit" />
                  </mat-form-field>
                }

                @if (
                  form.controls.category.value === Category.PestSpray ||
                  form.controls.category.value === Category.Pruning
                ) {
                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'season.targetPest' | t }}</mat-label>
                    <input matInput formControlName="targetPestOrPurpose" />
                  </mat-form-field>
                }

                <mat-form-field appearance="outline">
                  <mat-label>{{ 'season.laborDays' | t }}</mat-label>
                  <input matInput type="text" inputmode="decimal" formControlName="laborDays" />
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>{{ 'season.netCost' | t }}</mat-label>
                  <input matInput type="text" inputmode="decimal" formControlName="netCost" />
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>{{ 'season.vatRate' | t }}</mat-label>
                  <input matInput type="text" inputmode="decimal" formControlName="vatRate" />
                </mat-form-field>
              </div>

              <div class="right-align">
                <button mat-flat-button type="submit" [disabled]="form.invalid">
                  {{ 'season.addCareBtn' | t }}
                </button>
              </div>
            </form>
          </mat-card-content>
        </mat-card>
      }

      @if (overview) {
        <mat-chip-set>
          <mat-chip>{{ 'season.catFertilizer' | t }}: {{ overview.fertilizerTotalCost }} €</mat-chip>
          <mat-chip>{{ 'season.catPestSpray' | t }}: {{ overview.pestSprayTotalCost }} €</mat-chip>
          <mat-chip>{{ 'season.catTillage' | t }}: {{ overview.tillageTotalCost }} €</mat-chip>
          <mat-chip>{{ 'season.catWeedSpray' | t }}: {{ overview.weedSprayTotalCost }} €</mat-chip>
          <mat-chip>{{ 'season.catPruning' | t }}: {{ overview.pruningTotalCost }} €</mat-chip>
        </mat-chip-set>

        <h3>{{ 'season.careHistoryTitle' | t }}</h3>
        <div class="stack">
          @for (c of overview.entries; track c.id) {
            <div class="log-row">
              <div>
                <strong>{{ c.performedAt }}</strong> — <strong>{{ c.fieldName }}</strong> •
                {{ categoryKey(c.category) | t }}
                @if (c.category === Category.MechanicalTillage && c.tillageSubType !== Tillage.None) {
                  ({{ tillageKey(c.tillageSubType) | t }})
                }
                <div class="sub">
                  @if (c.productName) { {{ c.productName }} }
                  @if (c.quantityApplied) { ({{ c.quantityApplied }} {{ c.quantityUnit ?? '' }}) • }
                  @if (c.targetPestOrPurpose) { {{ c.targetPestOrPurpose }} • }
                  <strong>{{ c.totalCost }} €</strong>
                  @if (c.vatAmount > 0) { ({{ c.netCost }} € + {{ c.vatAmount }} € ΦΠΑ) }
                </div>
              </div>
              <button mat-icon-button color="warn" type="button" (click)="remove(c.id)">
                <mat-icon>delete</mat-icon>
              </button>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .stack { display: flex; flex-direction: column; gap: 16px; }
    .stack-form { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
    .inline-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
      gap: 12px;
      align-items: center;
    }
    .right-align { display: flex; justify-content: flex-end; }
    .log-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      background: #fff;
      border: 1px solid #dce5d9;
      border-radius: 8px;
    }
    .sub { font-size: 13px; color: #566454; }
  `]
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
          targetPest: '',
          quantityApplied: null,
          laborDays: null,
          netCost: null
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
  template: `
    <div class="stack">
      @if (editableFields.length > 0) {
        <mat-card appearance="outlined">
          <mat-card-header>
            <mat-card-title>{{ 'season.waterFormTitle' | t }}</mat-card-title>
          </mat-card-header>
          <mat-card-content>
            <form [formGroup]="form" (ngSubmit)="submit()" class="stack-form">
              <div class="inline-grid">
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'season.harvestDate' | t }}</mat-label>
                  <input matInput type="date" formControlName="date" />
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>{{ 'season.planField' | t }}</mat-label>
                  <mat-select formControlName="fieldId">
                    @for (f of editableFields; track f.id) {
                      <mat-option [value]="f.id">{{ f.name }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>{{ 'season.waterSource' | t }}</mat-label>
                  <mat-select formControlName="sourceType">
                    <mat-option [value]="Source.Irrigation">{{ 'season.sourceIrrigation' | t }}</mat-option>
                    <mat-option [value]="Source.Rainfall">{{ 'season.sourceRainfall' | t }}</mat-option>
                  </mat-select>
                </mat-form-field>
              </div>

              <div class="inline-grid">
                @if (form.controls.sourceType.value === Source.Irrigation) {
                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'season.durationHours' | t }}</mat-label>
                    <input matInput type="text" inputmode="decimal" formControlName="durationHours" />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'season.waterVolumeM3' | t }}</mat-label>
                    <input matInput type="text" inputmode="decimal" formControlName="waterVolumeCubicMeters" />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'season.waterCost' | t }}</mat-label>
                    <input matInput type="text" inputmode="decimal" formControlName="cost" />
                  </mat-form-field>
                } @else {
                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'season.rainfallMm' | t }}</mat-label>
                    <input matInput type="text" inputmode="decimal" formControlName="rainfallMm" />
                  </mat-form-field>
                }

                <mat-form-field appearance="outline">
                  <mat-label>{{ 'fields.notes' | t }}</mat-label>
                  <input matInput formControlName="notes" />
                </mat-form-field>
              </div>

              <div class="right-align">
                <button mat-flat-button type="submit" [disabled]="form.invalid">
                  {{ 'season.addWaterBtn' | t }}
                </button>
              </div>
            </form>
          </mat-card-content>
        </mat-card>
      }

      @if (overview) {
        <mat-chip-set>
          <mat-chip>
            💧 {{ 'season.sourceIrrigation' | t }}: {{ overview.totalIrrigatedCubicMeters }} m³ ({{ overview.totalIrrigationHours }} h • {{ overview.totalIrrigationCost }} €)
          </mat-chip>
          <mat-chip>
            🌧 {{ 'season.sourceRainfall' | t }}: {{ overview.totalRainfallMm }} mm ({{ overview.rainEventsCount }})
          </mat-chip>
        </mat-chip-set>

        <h3>{{ 'season.waterHistoryTitle' | t }}</h3>
        <div class="stack">
          @for (w of overview.entries; track w.id) {
            <div class="log-row">
              <div>
                <strong>{{ w.date }}</strong> — <strong>{{ w.fieldName }}</strong> •
                {{ (w.sourceType === Source.Irrigation ? 'season.sourceIrrigation' : 'season.sourceRainfall') | t }}
                <div class="sub">
                  @if (w.sourceType === Source.Irrigation) {
                    @if (w.durationHours) { {{ w.durationHours }} h • }
                    @if (w.waterVolumeCubicMeters) { <strong>{{ w.waterVolumeCubicMeters }} m³</strong> }
                    @if (w.cost) { • {{ w.cost }} € }
                  } @else {
                    @if (w.rainfallMm) { <strong>{{ w.rainfallMm }} mm</strong> }
                  }
                  @if (w.notes) { • {{ w.notes }} }
                </div>
              </div>
              <button mat-icon-button color="warn" type="button" (click)="remove(w.id)">
                <mat-icon>delete</mat-icon>
              </button>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .stack { display: flex; flex-direction: column; gap: 16px; }
    .stack-form { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
    .inline-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 12px;
      align-items: center;
    }
    .right-align { display: flex; justify-content: flex-end; }
    .log-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      background: #fff;
      border: 1px solid #dce5d9;
      border-radius: 8px;
    }
    .sub { font-size: 13px; color: #566454; }
  `]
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
  template: `
    <div class="stack">
      <mat-card appearance="outlined">
        <mat-card-header>
          <mat-card-title>{{ 'season.salesFormTitle' | t }}</mat-card-title>
        </mat-card-header>
        <mat-card-content>
          <form [formGroup]="form" (ngSubmit)="submit()" class="stack-form">
            <div class="inline-grid">
              <mat-form-field appearance="outline">
                <mat-label>{{ 'season.saleSourceSeason' | t }}</mat-label>
                <mat-select formControlName="saleSeasonId" (selectionChange)="refreshSelectedStock()">
                  @for (s of seasons; track s.id) {
                    <mat-option [value]="s.id">{{ s.name }}</mat-option>
                  }
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>{{ 'season.saleDate' | t }}</mat-label>
                <input matInput type="date" formControlName="saleDate" />
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>{{ 'season.buyerType' | t }}</mat-label>
                <mat-select formControlName="buyerType">
                  <mat-option [value]="Buyer.Wholesale">{{ 'season.buyerWholesale' | t }}</mat-option>
                  <mat-option [value]="Buyer.Cooperative">{{ 'season.buyerCoop' | t }}</mat-option>
                  <mat-option [value]="Buyer.RetailTin">{{ 'season.buyerRetailTin' | t }}</mat-option>
                  <mat-option [value]="Buyer.Private">{{ 'season.buyerPrivate' | t }}</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>{{ 'season.buyerName' | t }}</mat-label>
                <input matInput formControlName="buyerName" />
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>{{ 'season.saleScopeField' | t }}</mat-label>
                <mat-select formControlName="fieldId" (selectionChange)="refreshSelectedStock()">
                  <mat-option [value]="null">— {{ 'season.allocSeason' | t }} —</mat-option>
                  @for (f of editableFields; track f.id) {
                    <mat-option [value]="f.id">{{ f.name }}</mat-option>
                  }
                </mat-select>
              </mat-form-field>
            </div>

            <div class="inline-grid">
              <mat-form-field appearance="outline">
                <mat-label>{{ 'season.saleUnitMode' | t }}</mat-label>
                <mat-select formControlName="unitMode">
                  <mat-option value="kg">{{ 'season.unitKg' | t }}</mat-option>
                  <mat-option value="liters">{{ 'season.unitLiters' | t }}</mat-option>
                  <mat-option value="tins">{{ 'season.unitTins' | t }}</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>{{ 'season.saleQuantityInput' | t }}</mat-label>
                <input matInput type="text" inputmode="decimal" formControlName="quantityInput" />
                <mat-hint>= {{ resolvedKg() }} kg</mat-hint>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>{{ 'season.pricePerKgNet' | t }}</mat-label>
                <input matInput type="text" inputmode="decimal" formControlName="pricePerKgNet" />
              </mat-form-field>

              <div class="checkbox-center">
                <mat-checkbox formControlName="includesVat">{{ 'season.includesVat' | t }}</mat-checkbox>
              </div>

              @if (form.controls.includesVat.value) {
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'season.vatRate' | t }}</mat-label>
                  <input matInput type="text" inputmode="decimal" formControlName="vatRate" />
                </mat-form-field>
              }
            </div>

            <div class="stock-row">
              <span class="sub">
                {{ 'season.availableUnsoldOil' | t }}:
                <strong>{{ availableUnsoldKg() }} kg</strong>
                ({{ availableUnsoldTins() }} {{ 'season.tinsUnit' | t }})
              </span>
              @if (exceedsUnsoldOil()) {
                <span class="error-text">{{ 'season.exceedsUnsoldOil' | t }}</span>
              }
            </div>

            <div class="right-align">
              <button mat-flat-button type="submit" [disabled]="form.invalid || exceedsUnsoldOil()">
                {{ 'season.addSaleBtn' | t }}
              </button>
            </div>
          </form>
        </mat-card-content>
      </mat-card>

      @if (overview) {
        <mat-chip-set>
          <mat-chip>
            {{ 'season.kpiSalesRevenue' | t }}: <strong>{{ overview.totalRevenueNet }} €</strong> ({{ overview.totalRevenueGross }} € gross)
          </mat-chip>
          <mat-chip>
            {{ 'season.kpiRemainingOil' | t }}: <strong>{{ overview.yourRemainingUnsoldOilKg }} kg</strong> ({{ overview.yourRemainingUnsoldOilTins }} {{ 'season.tinsUnit' | t }})
          </mat-chip>
        </mat-chip-set>

        @if (overview.obligations.length > 0 || overview.distributions.length > 0) {
          <mat-card appearance="outlined">
            <mat-card-header>
              <mat-card-title>{{ 'season.distributionsTitle' | t }}</mat-card-title>
            </mat-card-header>
            <mat-card-content class="stack-sm">
              @for (ob of overview.obligations; track ob.fieldId + '-' + ob.distributionType) {
                <div class="log-row">
                  <div>
                    <strong>{{ ob.fieldName }}</strong>
                    —
                    {{ (ob.distributionType === DistType.OilRent ? 'season.distTypeOilRent' : 'season.distTypeMisaka') | t }}
                    @if (ob.defaultRecipientName) { ({{ ob.defaultRecipientName }}) }
                    <div class="sub">
                      {{ 'season.distOwed' | t }}: <strong>{{ ob.owedOilKg }} kg</strong> •
                      {{ 'season.distDelivered' | t }}: <strong>{{ ob.deliveredOilKg }} kg</strong> •
                      {{ 'season.distPending' | t }}: <strong>{{ ob.pendingOilKg }} kg</strong>
                    </div>
                  </div>
                  @if (ob.pendingOilKg > 0) {
                    <button mat-stroked-button color="primary" type="button" (click)="markGiven(ob)">
                      <mat-icon>check_circle</mat-icon>
                      {{ 'season.distMarkGiven' | t }} ({{ ob.pendingOilKg }} kg)
                    </button>
                  } @else {
                    <span class="settled-badge">{{ 'season.distSettled' | t }}</span>
                  }
                </div>
              }

              @if (overview.distributions.length > 0) {
                <h4>{{ 'season.distHistoryTitle' | t }}</h4>
                @for (d of overview.distributions; track d.id) {
                  <div class="log-row">
                    <div>
                      <strong>{{ d.deliveryDate }}</strong> — {{ d.fieldName }}
                      ({{ (d.distributionType === DistType.OilRent ? 'season.distTypeOilRent' : 'season.distTypeMisaka') | t }})
                      @if (d.recipientName) { • {{ d.recipientName }} }
                      <div class="sub">
                        <strong>{{ d.quantityOilKg }} kg</strong> ({{ d.quantityOilTins }} {{ 'season.tinsUnit' | t }})
                      </div>
                    </div>
                    <button mat-icon-button color="warn" type="button" (click)="removeDistribution(d.id)">
                      <mat-icon>delete</mat-icon>
                    </button>
                  </div>
                }
              }
            </mat-card-content>
          </mat-card>
        }

        <h3>{{ 'season.salesHistoryTitle' | t }}</h3>
        <div class="stack">
          @for (s of overview.entries; track s.id) {
            <div class="log-row">
              <div>
                <strong>{{ s.saleDate }}</strong>
                @if (s.buyerName) { — <strong>{{ s.buyerName }}</strong> }
                @if (s.fieldName) { ({{ s.fieldName }}) }
                <div class="sub">
                  {{ s.quantityOilKg }} kg ({{ s.quantityOilTins }} {{ 'season.tinsUnit' | t }}) ×
                  {{ s.pricePerKgNet }} €/kg = <strong>{{ s.subtotalNet }} €</strong>
                  @if (s.includesVat && s.vatAmount > 0) {
                    + {{ s.vatAmount }} € ΦΠΑ ({{ s.vatRate }}%) = <strong>{{ s.totalGross }} €</strong>
                  }
                </div>
              </div>
              <button mat-icon-button color="warn" type="button" (click)="remove(s.id)">
                <mat-icon>delete</mat-icon>
              </button>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .stack { display: flex; flex-direction: column; gap: 16px; }
    .stack-form { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
    .inline-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
      gap: 12px;
      align-items: center;
    }
    .checkbox-center { display: flex; align-items: center; }
    .right-align { display: flex; justify-content: flex-end; }
    .log-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 12px 14px;
      background: #fff;
      border: 1px solid #dce5d9;
      border-radius: 8px;
    }
    .sub { font-size: 13px; color: #566454; }
    .stock-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .error-text { font-size: 13px; color: #b71c1c; font-weight: 500; }
    .settled-badge { font-size: 13px; color: #2e7d32; font-weight: 600; }
    .stack-sm { display: flex; flex-direction: column; gap: 10px; }
  `]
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
