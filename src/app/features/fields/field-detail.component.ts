import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { FieldsService } from '../../core/services/fields.service';
import { I18nService } from '../../core/i18n/i18n.service';
import {
  FieldAccessRole,
  FieldDetailDto,
  FieldWeatherAdvisoryLevel,
  FieldWeatherForecastDto,
  StakeholderRelationship
} from '../../core/models/field.models';
import { FieldMapEditorComponent } from './field-map-editor.component';
import { DeleteFieldDialogComponent } from './delete-field-dialog.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-field-detail',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSnackBarModule,
    MatDialogModule,
    FieldMapEditorComponent,
    TranslatePipe
  ],
  template: `
    @if (field(); as f) {
      <div class="page-container stack">
        <div class="header-bar">
          <div class="title-block">
            <a mat-button routerLink="/fields">
              <mat-icon>arrow_back</mat-icon> {{ 'common.back' | t }}
            </a>
            <h1>{{ f.name }}</h1>
          </div>

          <div class="actions">
            @if (f.myRole >= AccessRole.Editor) {
              <a mat-stroked-button [routerLink]="['/fields', f.id, 'edit']">
                <mat-icon>edit</mat-icon> {{ 'common.edit' | t }}
              </a>
            }
            @if (f.myRole === AccessRole.Owner) {
              <button mat-stroked-button color="warn" (click)="deleteField(f)">
                <mat-icon>delete</mat-icon> {{ 'common.delete' | t }}
              </button>
            }
          </div>
        </div>

        <!-- Overview & Satellite Map Preview -->
        <mat-card appearance="outlined">
          <mat-card-content class="overview-body">
            <div class="kpi-strip">
              @if (f.areaStremmata !== null) {
                <div class="kpi">
                  <span class="label">{{ 'fields.areaStremmata' | t }}</span>
                  <strong>{{ f.areaStremmata }}</strong>
                </div>
              }
              @if (f.totalTreeCount !== null) {
                <div class="kpi">
                  <span class="label">{{ 'fields.totalTrees' | t }}</span>
                  <strong>{{ f.totalTreeCount }}</strong>
                </div>
              }
              @if (f.primaryVariety) {
                <div class="kpi">
                  <span class="label">{{ 'fields.primaryVariety' | t }}</span>
                  <strong>{{ f.primaryVariety }}</strong>
                </div>
              }
              <div class="kpi">
                <span class="label">{{ 'fields.irrigationSection' | t }}</span>
                <strong>{{ (f.hasIrrigation ? 'fields.irrigatedBadge' : 'fields.rainFedBadge') | t }}</strong>
              </div>
            </div>

            @if (f.pinLatitude !== null || f.boundaryGeoJson) {
              <app-field-map-editor
                [readonly]="true"
                [initialLatitude]="f.pinLatitude"
                [initialLongitude]="f.pinLongitude"
                [initialGeoJson]="f.boundaryGeoJson">
              </app-field-map-editor>
            }

            @if (f.treeGroups.length > 0) {
              <div class="groups-box">
                <h3>{{ 'fields.treesSection' | t }}</h3>
                <mat-chip-set>
                  @for (g of f.treeGroups; track g.id) {
                    <mat-chip>{{ g.label }}: {{ g.treeCount }} 🌳</mat-chip>
                  }
                </mat-chip-set>
              </div>
            }
          </mat-card-content>
        </mat-card>

        <!-- 7-Day GPS Weather & Wet-Weather Access Advisory -->
        <mat-card appearance="outlined">
          <mat-card-header>
            <mat-icon mat-card-avatar>cloud</mat-icon>
            <mat-card-title>{{ 'fields.weatherTitle' | t }}</mat-card-title>
          </mat-card-header>
          <mat-card-content class="weather-body">
            @if (weather(); as wx) {
              <div
                class="advisory-banner"
                [class.risk-high]="wx.advisoryLevel === Advisory.HighRainOrMudTrapRisk"
                [class.risk-caution]="wx.advisoryLevel === Advisory.CautionWetAccess"
                [class.risk-ok]="wx.advisoryLevel === Advisory.Favorable">
                {{ ('fields.advisory_' + wx.advisoryCode) | t }}
              </div>

              @if (wx.days.length > 0) {
                <div class="forecast-grid">
                  @for (d of wx.days; track d.date) {
                    <div class="day-card">
                      <div class="date">{{ d.date }}</div>
                      <div class="temps">{{ d.minTempCelsius }}° – {{ d.maxTempCelsius }}°C</div>
                      <div class="rain">🌧 {{ d.precipitationProbabilityPercent }}% ({{ d.precipitationMm }} mm)</div>
                      <div class="wind">💨 {{ d.maxWindSpeedKmh }} km/h</div>
                    </div>
                  }
                </div>
              }
            }
          </mat-card-content>
        </mat-card>

        <!-- Collaborators, Family & Sharecropping (Μισακά) -->
        <mat-card appearance="outlined">
          <mat-card-header>
            <mat-icon mat-card-avatar>group</mat-icon>
            <mat-card-title>{{ 'fields.sharingTitle' | t }}</mat-card-title>
            <mat-card-subtitle>{{ 'fields.sharingSubtitle' | t }}</mat-card-subtitle>
          </mat-card-header>

          <mat-card-content class="sharing-body">
            <div class="stakeholder-list">
              @for (s of f.stakeholders; track s.id) {
                <div class="stakeholder-row">
                  <div>
                    <strong>{{ s.displayName }}</strong>
                    @if (s.email) {
                      <span class="muted"> ({{ s.email }})</span>
                    }
                    <div class="splits">
                      {{ relationshipKey(s.relationshipType) | t }} •
                      {{ roleKey(s.accessRole) | t }} •
                      {{ 'fields.netOilShare' | t }}: <strong>{{ s.netOilSharePercent }}%</strong> •
                      {{ 'fields.expenseShare' | t }}: <strong>{{ s.expenseSharePercent }}%</strong>
                    </div>
                  </div>

                  <div class="row-actions">
                    @if (s.invitationToken && f.myRole === AccessRole.Owner) {
                      <button mat-stroked-button type="button" (click)="copyInviteLink(s.invitationToken)">
                        <mat-icon>content_copy</mat-icon> {{ 'fields.copyInvite' | t }}
                      </button>
                    }
                    @if (f.myRole === AccessRole.Owner) {
                      <button mat-icon-button color="warn" type="button" (click)="removeStakeholder(f.id, s.id)">
                        <mat-icon>person_remove</mat-icon>
                      </button>
                    }
                  </div>
                </div>
              }
            </div>

            @if (f.myRole === AccessRole.Owner) {
              <form [formGroup]="stakeholderForm" (ngSubmit)="addStakeholder(f.id)" class="stakeholder-form">
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'fields.stakeholderName' | t }}</mat-label>
                  <input matInput formControlName="externalName" />
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>{{ 'fields.stakeholderEmail' | t }}</mat-label>
                  <input matInput type="email" formControlName="email" />
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>{{ 'fields.roleViewer' | t }} / {{ 'fields.roleEditor' | t }}</mat-label>
                  <mat-select formControlName="accessRole">
                    <mat-option [value]="AccessRole.Viewer">{{ 'fields.roleViewer' | t }}</mat-option>
                    <mat-option [value]="AccessRole.Editor">{{ 'fields.roleEditor' | t }}</mat-option>
                  </mat-select>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>{{ 'fields.relationshipLabel' | t }}</mat-label>
                  <mat-select formControlName="relationshipType">
                    <mat-option [value]="Relationship.Owner">{{ 'fields.relOwner' | t }}</mat-option>
                    <mat-option [value]="Relationship.Manager">{{ 'fields.relManager' | t }}</mat-option>
                    <mat-option [value]="Relationship.CoOwner">{{ 'fields.relCoOwner' | t }}</mat-option>
                    <mat-option [value]="Relationship.FamilyHelper">{{ 'fields.relFamily' | t }}</mat-option>
                  </mat-select>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>{{ 'fields.netOilShare' | t }}</mat-label>
                  <input matInput type="number" min="0" max="100" formControlName="netOilSharePercent" />
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>{{ 'fields.expenseShare' | t }}</mat-label>
                  <input matInput type="number" min="0" max="100" formControlName="expenseSharePercent" />
                </mat-form-field>

                <button mat-flat-button type="submit" [disabled]="addingStakeholder()">
                  {{ 'fields.addStakeholderBtn' | t }}
                </button>
              </form>
            }
          </mat-card-content>
        </mat-card>
      </div>
    }
  `,
  styles: [`
    .stack {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .header-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }
    .title-block {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .title-block h1 {
      margin: 0;
      font-weight: 500;
    }
    .overview-body, .weather-body, .sharing-body {
      display: flex;
      flex-direction: column;
      gap: 16px;
      margin-top: 12px;
    }
    .kpi-strip {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
      gap: 12px;
    }
    .kpi {
      background: #f3f7f1;
      border-radius: 8px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .kpi .label {
      font-size: 12px;
      color: #556353;
    }
    .advisory-banner {
      padding: 10px 14px;
      border-radius: 6px;
      border: 1px solid #d5ded2;
      background: #f5f8f4;
      font-weight: 500;
    }
    .advisory-banner.risk-high {
      background: #fdf2f2;
      color: #9e1c1c;
      border-color: #f5c2c2;
    }
    .advisory-banner.risk-caution {
      background: #fffbeb;
      color: #7c4d00;
      border-color: #f7de9c;
    }
    .advisory-banner.risk-ok {
      background: #f1f8f0;
      color: #1f5122;
      border-color: #c5e0c2;
    }
    .forecast-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
      gap: 10px;
    }
    .day-card {
      border: 1px solid #dde5da;
      border-radius: 8px;
      padding: 10px;
      font-size: 13px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .day-card .date {
      font-weight: 600;
    }
    .stakeholder-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .stakeholder-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      padding: 10px 12px;
      border: 1px solid #e0e7dd;
      border-radius: 8px;
    }
    .muted {
      color: #5c6a5a;
      font-size: 13px;
    }
    .splits {
      font-size: 13px;
      margin-top: 2px;
    }
    .row-actions {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .stakeholder-form {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 10px;
      align-items: center;
      padding-top: 8px;
      border-top: 1px solid #e4ebe1;
    }
  `]
})
export class FieldDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly fieldsService = inject(FieldsService);
  private readonly i18n = inject(I18nService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);

  readonly AccessRole = FieldAccessRole;
  readonly Relationship = StakeholderRelationship;
  readonly Advisory = FieldWeatherAdvisoryLevel;

  readonly field = signal<FieldDetailDto | null>(null);
  readonly weather = signal<FieldWeatherForecastDto | null>(null);
  readonly addingStakeholder = signal(false);

  readonly stakeholderForm = this.fb.nonNullable.group({
    externalName: [''],
    email: ['', [Validators.email]],
    accessRole: [FieldAccessRole.Viewer],
    relationshipType: [StakeholderRelationship.CoOwner],
    netOilSharePercent: [0, [Validators.min(0), Validators.max(100)]],
    expenseSharePercent: [0, [Validators.min(0), Validators.max(100)]]
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadField(id);
      this.fieldsService.getWeather(id).subscribe({
        next: wx => this.weather.set(wx)
      });
    }
  }

  private loadField(id: string): void {
    this.fieldsService.getById(id).subscribe({
      next: detail => this.field.set(detail),
      error: () => void this.router.navigate(['/fields'])
    });
  }

  addStakeholder(fieldId: string): void {
    const raw = this.stakeholderForm.getRawValue();
    if (!raw.externalName.trim() && !raw.email.trim()) return;

    this.addingStakeholder.set(true);
    this.fieldsService
      .addStakeholder(fieldId, {
        externalName: raw.externalName.trim() || null,
        email: raw.email.trim() || null,
        accessRole: raw.accessRole,
        relationshipType: raw.relationshipType,
        netOilSharePercent: Number(raw.netOilSharePercent),
        expenseSharePercent: Number(raw.expenseSharePercent)
      })
      .subscribe({
        next: () => {
          this.addingStakeholder.set(false);
          this.stakeholderForm.reset({
            externalName: '',
            email: '',
            accessRole: FieldAccessRole.Viewer,
            relationshipType: StakeholderRelationship.CoOwner,
            netOilSharePercent: 0,
            expenseSharePercent: 0
          });
          this.loadField(fieldId);
        },
        error: () => this.addingStakeholder.set(false)
      });
  }

  removeStakeholder(fieldId: string, stakeholderId: string): void {
    this.fieldsService.removeStakeholder(fieldId, stakeholderId).subscribe(() => {
      this.loadField(fieldId);
    });
  }

  copyInviteLink(token: string): void {
    const url = `${window.location.origin}/fields/invite/${token}`;
    void navigator.clipboard.writeText(url);
    this.snackBar.open(this.i18n.translate('fields.inviteCopied'), 'OK', { duration: 3000 });
  }

  deleteField(field: FieldDetailDto): void {
    const ref = this.dialog.open(DeleteFieldDialogComponent, {
      data: { fieldName: field.name },
      disableClose: true
    });

    ref.afterClosed().subscribe(confirmed => {
      if (confirmed) {
        this.fieldsService.delete(field.id).subscribe(() => {
          this.snackBar.open(this.i18n.translate('fields.deleteSuccess'), 'OK', { duration: 3000 });
          void this.router.navigate(['/fields']);
        });
      }
    });
  }

  roleKey(role: FieldAccessRole): string {
    switch (role) {
      case FieldAccessRole.Owner:
        return 'fields.roleOwner';
      case FieldAccessRole.Editor:
        return 'fields.roleEditor';
      default:
        return 'fields.roleViewer';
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
