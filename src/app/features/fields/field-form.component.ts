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
  templateUrl: './field-form.component.html',
  styleUrl: './field-form.component.scss'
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
