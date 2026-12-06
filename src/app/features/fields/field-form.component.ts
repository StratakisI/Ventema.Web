import { Component, OnInit, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { FieldsService } from '../../core/services/fields.service';
import {
  FieldOwnershipType,
  FieldTreeGroupInput,
  IrrigationMethod,
  LimiterType,
  OlivePurpose,
  RoadAccessType,
  SoilType,
  TerrainType,
  TreeAgeBracket,
  UpsertFieldPayload,
  WetWeatherAccess
} from '../../core/models/field.models';
import {
  FieldMapEditorComponent,
  FieldMapGeometryEvent
} from './field-map-editor.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';
import { decimalValidator, parseLocalizedDecimal } from '../../shared/utils/decimal-input';

@Component({
  selector: 'app-field-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatAutocompleteModule,
    FieldMapEditorComponent,
    TranslatePipe
  ],
  template: `
    <div class="page-container">
      <div class="top-bar">
        <a mat-button routerLink="/fields">
          <mat-icon>arrow_back</mat-icon> {{ 'common.back' | t }}
        </a>
        <h1>{{ (isEditMode() ? 'fields.editTitle' : 'fields.createTitle') | t }}</h1>
      </div>

      <form [formGroup]="form" (ngSubmit)="save()" class="sections-stack">
        <!-- 1. Name, Area & Satellite Map -->
        <mat-card appearance="outlined">
          <mat-card-header>
            <mat-card-title>{{ 'fields.mapSection' | t }}</mat-card-title>
            <mat-card-subtitle>{{ 'fields.mapHint' | t }}</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content class="card-body">
            <div class="two-col">
              <mat-form-field appearance="outline">
                <mat-label>{{ 'fields.name' | t }}</mat-label>
                <input matInput formControlName="name" />
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>{{ 'fields.areaStremmata' | t }}</mat-label>
                <input
                  matInput
                  type="text"
                  inputmode="decimal"
                  formControlName="areaStremmata"
                  (input)="onManualAreaInput()" />
                @if (form.controls.isAreaFromPolygon.value) {
                  <mat-hint>{{ 'fields.autoCalculatedArea' | t }}</mat-hint>
                }
                @if (form.controls.areaStremmata.invalid && form.controls.areaStremmata.touched) {
                  <mat-error>{{ 'common.invalidDecimal' | t }}</mat-error>
                }
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>{{ 'fields.ownershipLabel' | t }}</mat-label>
                <mat-select formControlName="ownershipType" (selectionChange)="updateRentValidators()">
                  <mat-option [value]="Ownership.Owned">{{ 'fields.ownershipOwned' | t }}</mat-option>
                  <mat-option [value]="Ownership.RentedCash">{{ 'fields.ownershipRentedCash' | t }}</mat-option>
                  <mat-option [value]="Ownership.RentedOilPerTree">{{ 'fields.ownershipRentedOilPerTree' | t }}</mat-option>
                  <mat-option [value]="Ownership.Misaka">{{ 'fields.ownershipMisaka' | t }}</mat-option>
                </mat-select>
              </mat-form-field>

              @if (form.controls.ownershipType.value === Ownership.RentedCash) {
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'fields.annualRentCash' | t }}</mat-label>
                  <input matInput type="number" step="1" min="1" formControlName="annualRentCash" />
                  @if (form.controls.annualRentCash.invalid && form.controls.annualRentCash.touched) {
                    <mat-error>{{ 'fields.rentWholeNumberError' | t }}</mat-error>
                  }
                </mat-form-field>
              }

              @if (form.controls.ownershipType.value === Ownership.RentedOilPerTree) {
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'fields.rentOilKgPerTree' | t }}</mat-label>
                  <input matInput type="text" inputmode="decimal" formControlName="rentOilKgPerTree" />
                  @if (form.controls.rentOilKgPerTree.invalid && form.controls.rentOilKgPerTree.touched) {
                    <mat-error>{{ 'common.invalidDecimal' | t }}</mat-error>
                  }
                </mat-form-field>
              }

              @if (form.controls.ownershipType.value !== Ownership.Owned) {
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'fields.landlordName' | t }}</mat-label>
                  <input matInput formControlName="landlordName" />
                </mat-form-field>
              }
            </div>

            <app-field-map-editor
              [initialLatitude]="initialLat()"
              [initialLongitude]="initialLng()"
              [initialGeoJson]="initialGeoJson()"
              (geometryChanged)="onGeometryChanged($event)">
            </app-field-map-editor>
          </mat-card-content>
        </mat-card>

        <!-- 2. Olive Trees & Mixed Groups -->
        <mat-card appearance="outlined">
          <mat-card-header>
            <mat-card-title>{{ 'fields.treesSection' | t }}</mat-card-title>
          </mat-card-header>
          <mat-card-content class="card-body">
            <div class="two-col">
              <mat-form-field appearance="outline">
                <mat-label>{{ 'fields.totalTrees' | t }}</mat-label>
                <input matInput type="number" formControlName="totalTreeCount" />
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>{{ 'fields.primaryVariety' | t }}</mat-label>
                <input matInput formControlName="primaryVariety" [matAutocomplete]="varietyAuto" />
                <mat-autocomplete #varietyAuto="matAutocomplete">
                  @for (v of presetVarieties; track v) {
                    <mat-option [value]="v">{{ v }}</mat-option>
                  }
                </mat-autocomplete>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>{{ 'fields.ageBracket' | t }}</mat-label>
                <mat-select formControlName="primaryAgeBracket">
                  <mat-option [value]="AgeBracket.Unknown">{{ 'fields.ageUnknown' | t }}</mat-option>
                  <mat-option [value]="AgeBracket.YoungUnder10">{{ 'fields.ageYoung' | t }}</mat-option>
                  <mat-option [value]="AgeBracket.Productive10To50">{{ 'fields.ageProductive' | t }}</mat-option>
                  <mat-option [value]="AgeBracket.Mature50To100">{{ 'fields.ageMature' | t }}</mat-option>
                  <mat-option [value]="AgeBracket.AncientOver100">{{ 'fields.ageAncient' | t }}</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>{{ 'fields.approxAgeYears' | t }}</mat-label>
                <input matInput type="number" formControlName="approximateAgeYears" />
              </mat-form-field>
            </div>

            <div formArrayName="treeGroups" class="groups-stack">
              @for (group of treeGroups.controls; track $index; let i = $index) {
                <div [formGroupName]="i" class="group-row">
                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'fields.groupLabel' | t }}</mat-label>
                    <input matInput formControlName="label" />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'fields.groupCount' | t }}</mat-label>
                    <input matInput type="number" formControlName="treeCount" />
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'fields.ageBracket' | t }}</mat-label>
                    <mat-select formControlName="ageBracket">
                      <mat-option [value]="AgeBracket.YoungUnder10">{{ 'fields.ageYoung' | t }}</mat-option>
                      <mat-option [value]="AgeBracket.Productive10To50">{{ 'fields.ageProductive' | t }}</mat-option>
                      <mat-option [value]="AgeBracket.Mature50To100">{{ 'fields.ageMature' | t }}</mat-option>
                      <mat-option [value]="AgeBracket.AncientOver100">{{ 'fields.ageAncient' | t }}</mat-option>
                    </mat-select>
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'fields.purpose' | t }}</mat-label>
                    <mat-select formControlName="purpose">
                      <mat-option [value]="Purpose.Oil">{{ 'fields.purposeOil' | t }}</mat-option>
                      <mat-option [value]="Purpose.Table">{{ 'fields.purposeTable' | t }}</mat-option>
                      <mat-option [value]="Purpose.Dual">{{ 'fields.purposeDual' | t }}</mat-option>
                    </mat-select>
                  </mat-form-field>

                  <button type="button" mat-icon-button color="warn" (click)="removeTreeGroup(i)">
                    <mat-icon>delete</mat-icon>
                  </button>
                </div>
              }
            </div>

            <div>
              <button type="button" mat-stroked-button (click)="addTreeGroup()">
                <mat-icon>add</mat-icon> {{ 'fields.addTreeGroup' | t }}
              </button>
            </div>
          </mat-card-content>
        </mat-card>

        <!-- 3. Terrain, Soil & Rain / Road Accessibility -->
        <mat-card appearance="outlined">
          <mat-card-header>
            <mat-card-title>{{ 'fields.terrainAndAccessSection' | t }}</mat-card-title>
          </mat-card-header>
          <mat-card-content class="card-body">
            <div class="two-col">
              <mat-form-field appearance="outline">
                <mat-label>{{ 'fields.terrain' | t }}</mat-label>
                <mat-select formControlName="terrainType">
                  <mat-option [value]="Terrain.Unknown">{{ 'common.unknown' | t }}</mat-option>
                  <mat-option [value]="Terrain.Flat">{{ 'fields.terrainFlat' | t }}</mat-option>
                  <mat-option [value]="Terrain.GentleSlope">{{ 'fields.terrainGentle' | t }}</mat-option>
                  <mat-option [value]="Terrain.SteepHill">{{ 'fields.terrainSteep' | t }}</mat-option>
                  <mat-option [value]="Terrain.Terraced">{{ 'fields.terrainTerraced' | t }}</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>{{ 'fields.soil' | t }}</mat-label>
                <mat-select formControlName="soilType">
                  <mat-option [value]="Soil.Unknown">{{ 'common.unknown' | t }}</mat-option>
                  <mat-option [value]="Soil.Clay">{{ 'fields.soilClay' | t }}</mat-option>
                  <mat-option [value]="Soil.Sandy">{{ 'fields.soilSandy' | t }}</mat-option>
                  <mat-option [value]="Soil.Loamy">{{ 'fields.soilLoamy' | t }}</mat-option>
                  <mat-option [value]="Soil.Calcareous">{{ 'fields.soilCalcareous' | t }}</mat-option>
                  <mat-option [value]="Soil.Rocky">{{ 'fields.soilRocky' | t }}</mat-option>
                  <mat-option [value]="Soil.Other">{{ 'fields.soilOther' | t }}</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>{{ 'fields.roadAccess' | t }}</mat-label>
                <mat-select formControlName="roadAccessType">
                  <mat-option [value]="Road.Unknown">{{ 'common.unknown' | t }}</mat-option>
                  <mat-option [value]="Road.PavedRoad">{{ 'fields.roadPaved' | t }}</mat-option>
                  <mat-option [value]="Road.PassableRuralRoad">{{ 'fields.roadPassable' | t }}</mat-option>
                  <mat-option [value]="Road.Rough4x4Only">{{ 'fields.roadRough4x4' | t }}</mat-option>
                  <mat-option [value]="Road.FootpathOnly">{{ 'fields.roadFootpath' | t }}</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>{{ 'fields.wetAccess' | t }}</mat-label>
                <mat-select formControlName="wetWeatherAccess">
                  <mat-option [value]="Wet.Unknown">{{ 'common.unknown' | t }}</mat-option>
                  <mat-option [value]="Wet.AllWeather">{{ 'fields.wetAllWeather' | t }}</mat-option>
                  <mat-option [value]="Wet.NeedsDryingAfterRain">{{ 'fields.wetWaitDry' | t }}</mat-option>
                  <mat-option [value]="Wet.InaccessibleWhenWet">{{ 'fields.wetInaccessible' | t }}</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>{{ 'fields.canExitInRain' | t }}</mat-label>
                <mat-select formControlName="canExitDuringRain">
                  <mat-option [value]="null">{{ 'common.unknown' | t }}</mat-option>
                  <mat-option [value]="true">{{ 'common.yes' | t }}</mat-option>
                  <mat-option [value]="false">{{ 'common.no' | t }}</mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>{{ 'fields.accessNotes' | t }}</mat-label>
                <input matInput formControlName="accessNotes" />
              </mat-form-field>
            </div>
          </mat-card-content>
        </mat-card>

        <!-- 4. Irrigation & Plumbing Limiters -->
        <mat-card appearance="outlined">
          <mat-card-header>
            <mat-card-title>{{ 'fields.irrigationSection' | t }}</mat-card-title>
          </mat-card-header>
          <mat-card-content class="card-body">
            <mat-checkbox formControlName="hasIrrigation">{{ 'fields.hasIrrigation' | t }}</mat-checkbox>

            @if (form.controls.hasIrrigation.value) {
              <div class="two-col">
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'fields.irrigationMethod' | t }}</mat-label>
                  <mat-select formControlName="irrigationMethod">
                    <mat-option [value]="IrrMethod.Drip">{{ 'fields.irrDrip' | t }}</mat-option>
                    <mat-option [value]="IrrMethod.MicroSprinkler">{{ 'fields.irrSprinkler' | t }}</mat-option>
                    <mat-option [value]="IrrMethod.Hose">{{ 'fields.irrHose' | t }}</mat-option>
                    <mat-option [value]="IrrMethod.Other">{{ 'fields.irrOther' | t }}</mat-option>
                  </mat-select>
                </mat-form-field>

                <div class="checkbox-align">
                  <mat-checkbox formControlName="hasLimiters">{{ 'fields.hasLimiters' | t }}</mat-checkbox>
                </div>
              </div>

              @if (form.controls.hasLimiters.value) {
                <div class="two-col">
                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'fields.limiterType' | t }}</mat-label>
                    <mat-select formControlName="limiterType">
                      <mat-option [value]="LimType.PressureCompensating">{{ 'fields.limPressureComp' | t }}</mat-option>
                      <mat-option [value]="LimType.StandardInline">{{ 'fields.limInline' | t }}</mat-option>
                      <mat-option [value]="LimType.Adjustable">{{ 'fields.limAdjustable' | t }}</mat-option>
                      <mat-option [value]="LimType.Other">{{ 'fields.limOther' | t }}</mat-option>
                    </mat-select>
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'fields.limiterFlowLph' | t }}</mat-label>
                    <input matInput type="text" inputmode="decimal" formControlName="limiterFlowLph" />
                    @if (form.controls.limiterFlowLph.invalid && form.controls.limiterFlowLph.touched) {
                      <mat-error>{{ 'common.invalidDecimal' | t }}</mat-error>
                    }
                  </mat-form-field>

                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'fields.limitersPerTree' | t }}</mat-label>
                    <input matInput type="number" formControlName="limitersPerTree" />
                  </mat-form-field>
                </div>
              }
            }

            <mat-form-field appearance="outline">
              <mat-label>{{ 'fields.notes' | t }}</mat-label>
              <textarea matInput rows="3" formControlName="notes"></textarea>
            </mat-form-field>
          </mat-card-content>
        </mat-card>

        <div class="submit-bar">
          <a mat-button routerLink="/fields">{{ 'common.cancel' | t }}</a>
          <button mat-flat-button type="submit" [disabled]="form.invalid || saving()">
            {{ 'common.save' | t }}
          </button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .top-bar {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 16px;
    }
    .top-bar h1 {
      margin: 0;
      font-weight: 500;
    }
    .sections-stack {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .card-body {
      display: flex;
      flex-direction: column;
      gap: 14px;
      margin-top: 14px;
    }
    .two-col {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 12px;
    }
    .groups-stack {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .group-row {
      display: grid;
      grid-template-columns: 2fr 1fr 1.4fr 1.2fr auto;
      gap: 8px;
      align-items: center;
    }
    .checkbox-align {
      display: flex;
      align-items: center;
    }
    .submit-bar {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      padding-bottom: 32px;
    }
    @media (max-width: 760px) {
      .group-row {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class FieldFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fieldsService = inject(FieldsService);

  readonly Ownership = FieldOwnershipType;
  readonly AgeBracket = TreeAgeBracket;
  readonly Purpose = OlivePurpose;
  readonly Terrain = TerrainType;
  readonly Soil = SoilType;
  readonly Road = RoadAccessType;
  readonly Wet = WetWeatherAccess;
  readonly IrrMethod = IrrigationMethod;
  readonly LimType = LimiterType;

  readonly presetVarieties = [
    'Κορωνέικη (Koroneiki)',
    'Καλαμών (Kalamon)',
    'Αθηνολιά / Μαστοειδής',
    'Μανάκι (Manaki)',
    'Χονδρολιά (Chondrolia)',
    'Μεγαρίτικη (Megaritiki)',
    'Αμφίσσης (Amfissis)'
  ];

  readonly isEditMode = signal(false);
  readonly saving = signal(false);
  private fieldId: string | null = null;

  readonly initialLat = signal<number | null>(null);
  readonly initialLng = signal<number | null>(null);
  readonly initialGeoJson = signal<string | null>(null);

  readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    ownershipType: [FieldOwnershipType.Owned, [Validators.required]],
    annualRentCash: [null as number | null],
    rentOilKgPerTree: [null as string | number | null],
    landlordName: [''],
    areaStremmata: [null as string | number | null, [decimalValidator({ min: 0.001, max: 50000, maxDecimals: 3 })]],
    isAreaFromPolygon: [false],
    pinLatitude: [null as number | null],
    pinLongitude: [null as number | null],
    boundaryGeoJson: [null as string | null],
    totalTreeCount: [null as number | null, [Validators.min(0), Validators.max(500000), Validators.pattern(/^\d+$/)]],
    primaryAgeBracket: [TreeAgeBracket.Unknown],
    approximateAgeYears: [null as number | null, [Validators.min(0), Validators.max(3000), Validators.pattern(/^\d+$/)]],
    primaryVariety: [''],
    terrainType: [TerrainType.Unknown],
    soilType: [SoilType.Unknown],
    soilNotes: [''],
    roadAccessType: [RoadAccessType.Unknown],
    wetWeatherAccess: [WetWeatherAccess.Unknown],
    canExitDuringRain: [null as boolean | null],
    accessNotes: [''],
    hasIrrigation: [false],
    irrigationMethod: [IrrigationMethod.Drip],
    hasLimiters: [false],
    limiterType: [LimiterType.PressureCompensating],
    limiterFlowLph: [null as string | number | null, [decimalValidator({ min: 0.01, max: 1000, maxDecimals: 2 })]],
    limitersPerTree: [null as number | null],
    notes: [''],
    treeGroups: this.fb.array<FormGroup>([])
  });

  get treeGroups(): FormArray<FormGroup> {
    return this.form.controls.treeGroups;
  }

  ngOnInit(): void {
    this.fieldId = this.route.snapshot.paramMap.get('id');
    if (this.fieldId) {
      this.isEditMode.set(true);
      this.fieldsService.getById(this.fieldId).subscribe(f => {
        this.initialLat.set(f.pinLatitude);
        this.initialLng.set(f.pinLongitude);
        this.initialGeoJson.set(f.boundaryGeoJson);

        this.form.patchValue({
          name: f.name,
          ownershipType: f.ownershipType,
          annualRentCash: f.annualRentCash,
          rentOilKgPerTree: f.rentOilKgPerTree,
          landlordName: f.landlordName ?? '',
          areaStremmata: f.areaStremmata,
          isAreaFromPolygon: f.isAreaFromPolygon,
          pinLatitude: f.pinLatitude,
          pinLongitude: f.pinLongitude,
          boundaryGeoJson: f.boundaryGeoJson,
          totalTreeCount: f.totalTreeCount,
          primaryAgeBracket: f.primaryAgeBracket,
          approximateAgeYears: f.approximateAgeYears,
          primaryVariety: f.primaryVariety ?? '',
          terrainType: f.terrainType,
          soilType: f.soilType,
          soilNotes: f.soilNotes ?? '',
          roadAccessType: f.roadAccessType,
          wetWeatherAccess: f.wetWeatherAccess,
          canExitDuringRain: f.canExitDuringRain,
          accessNotes: f.accessNotes ?? '',
          hasIrrigation: f.hasIrrigation,
          irrigationMethod: f.irrigationMethod || IrrigationMethod.Drip,
          hasLimiters: f.hasLimiters,
          limiterType: f.limiterType || LimiterType.PressureCompensating,
          limiterFlowLph: f.limiterFlowLph,
          limitersPerTree: f.limitersPerTree,
          notes: f.notes ?? ''
        });

        f.treeGroups.forEach(g => this.addTreeGroup(g));
        this.updateRentValidators();
      });
    } else {
      this.updateRentValidators();
    }
  }

  updateRentValidators(): void {
    const type = this.form.controls.ownershipType.value;
    const cashCtrl = this.form.controls.annualRentCash;
    const oilCtrl = this.form.controls.rentOilKgPerTree;
    if (type === FieldOwnershipType.RentedCash) {
      cashCtrl.setValidators([Validators.required, Validators.min(1), Validators.max(1000000), Validators.pattern(/^\d+$/)]);
      oilCtrl.clearValidators();
    } else if (type === FieldOwnershipType.RentedOilPerTree) {
      oilCtrl.setValidators([decimalValidator({ required: true, min: 0.01, max: 100, maxDecimals: 3 })]);
      cashCtrl.clearValidators();
    } else {
      cashCtrl.clearValidators();
      oilCtrl.clearValidators();
    }

    cashCtrl.updateValueAndValidity();
    oilCtrl.updateValueAndValidity();
  }

  addTreeGroup(existing?: Partial<FieldTreeGroupInput>): void {
    this.treeGroups.push(
      this.fb.group({
        label: [existing?.label ?? '', [Validators.required]],
        treeCount: [existing?.treeCount ?? 10, [Validators.required, Validators.min(1)]],
        ageBracket: [existing?.ageBracket ?? TreeAgeBracket.Productive10To50],
        plantingYear: [existing?.plantingYear ?? null],
        variety: [existing?.variety ?? ''],
        purpose: [existing?.purpose ?? OlivePurpose.Oil]
      })
    );
  }

  removeTreeGroup(index: number): void {
    this.treeGroups.removeAt(index);
  }

  onManualAreaInput(): void {
    this.form.controls.isAreaFromPolygon.setValue(false);
  }

  onGeometryChanged(evt: FieldMapGeometryEvent): void {
    this.form.patchValue({
      pinLatitude: evt.pinLatitude,
      pinLongitude: evt.pinLongitude,
      boundaryGeoJson: evt.boundaryGeoJson
    });

    if (evt.calculatedStremmata !== null) {
      this.form.patchValue({
        areaStremmata: evt.calculatedStremmata,
        isAreaFromPolygon: true
      });
    } else if (this.form.controls.isAreaFromPolygon.value) {
      this.form.patchValue({
        areaStremmata: null,
        isAreaFromPolygon: false
      });
    }
  }

  save(): void {
    if (this.form.invalid) return;
    this.saving.set(true);

    const raw = this.form.getRawValue();
    const payload: UpsertFieldPayload = {
      name: raw.name ?? '',
      areaStremmata: parseLocalizedDecimal(raw.areaStremmata),
      isAreaFromPolygon: !!raw.isAreaFromPolygon,
      pinLatitude: raw.pinLatitude,
      pinLongitude: raw.pinLongitude,
      boundaryGeoJson: raw.boundaryGeoJson,
      totalTreeCount: raw.totalTreeCount,
      primaryAgeBracket: raw.primaryAgeBracket ?? TreeAgeBracket.Unknown,
      approximateAgeYears: raw.approximateAgeYears,
      primaryVariety: raw.primaryVariety || null,
      terrainType: raw.terrainType ?? TerrainType.Unknown,
      soilType: raw.soilType ?? SoilType.Unknown,
      soilNotes: raw.soilNotes || null,
      roadAccessType: raw.roadAccessType ?? RoadAccessType.Unknown,
      wetWeatherAccess: raw.wetWeatherAccess ?? WetWeatherAccess.Unknown,
      canExitDuringRain: raw.canExitDuringRain,
      accessNotes: raw.accessNotes || null,
      hasIrrigation: !!raw.hasIrrigation,
      irrigationMethod: raw.irrigationMethod ?? IrrigationMethod.None,
      hasLimiters: !!raw.hasLimiters,
      limiterType: raw.limiterType ?? LimiterType.None,
      limiterFlowLph: parseLocalizedDecimal(raw.limiterFlowLph),
      limitersPerTree: raw.limitersPerTree,
      notes: raw.notes || null,
      ownershipType: raw.ownershipType ?? FieldOwnershipType.Owned,
      annualRentCash: raw.annualRentCash,
      rentOilKgPerTree: parseLocalizedDecimal(raw.rentOilKgPerTree),
      landlordName: raw.landlordName || null,
      treeGroups: this.treeGroups.controls.map(ctrl => ({
        label: ctrl.value.label,
        treeCount: Number(ctrl.value.treeCount),
        ageBracket: ctrl.value.ageBracket,
        plantingYear: ctrl.value.plantingYear,
        variety: ctrl.value.variety || null,
        purpose: ctrl.value.purpose
      }))
    };

    const request$ =
      this.isEditMode() && this.fieldId
        ? this.fieldsService.update(this.fieldId, payload)
        : this.fieldsService.create(payload);

    request$.subscribe({
      next: saved => {
        this.saving.set(false);
        void this.router.navigate(['/fields', saved.id]);
      },
      error: () => this.saving.set(false)
    });
  }
}
