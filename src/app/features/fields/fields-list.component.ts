import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { FieldsService } from '../../core/services/fields.service';
import { I18nService } from '../../core/i18n/i18n.service';
import {
  FieldAccessRole,
  FieldOwnershipType,
  FieldSummaryDto,
  WetWeatherAccess
} from '../../core/models/field.models';
import { DeleteFieldDialogComponent } from './delete-field-dialog.component';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-fields-list',
  standalone: true,
  imports: [
    RouterLink,
    MatCardModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatChipsModule,
    MatIconModule,
    MatDialogModule,
    MatSnackBarModule,
    TranslatePipe
  ],
  template: `
    <div class="page-container">
      <div class="header-row">
        <div>
          <h1>{{ 'fields.title' | t }}</h1>
          <p class="subtitle">{{ 'fields.subtitle' | t }}</p>
        </div>
        <a mat-flat-button routerLink="/fields/new">
          <mat-icon>add</mat-icon> {{ 'fields.addBtn' | t }}
        </a>
      </div>

      @if (fields().length > 0) {
        <div class="filter-bar">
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
      }

      @if (!loading() && fields().length === 0) {
        <mat-card appearance="outlined" class="empty-card">
          <mat-card-content>
            <p>{{ 'fields.empty' | t }}</p>
          </mat-card-content>
        </mat-card>
      }

      <div class="fields-grid">
        @for (f of filteredFields(); track f.id) {
          <mat-card appearance="outlined" class="field-card">
            <mat-card-header>
              <mat-card-title>{{ f.name }}</mat-card-title>
              <mat-card-subtitle>
                {{ roleKey(f.myRole) | t }}
                @if (f.myRole !== AccessRole.Owner && f.ownerName) {
                  • {{ f.ownerName }}
                }
              </mat-card-subtitle>
            </mat-card-header>

            <mat-card-content>
              <div class="metrics-row">
                @if (f.areaStremmata !== null) {
                  <span><strong>{{ f.areaStremmata }}</strong> στρ.</span>
                }
                @if (f.totalTreeCount !== null) {
                  <span><strong>{{ f.totalTreeCount }}</strong> 🌳</span>
                }
                @if (f.primaryVariety) {
                  <span>{{ f.primaryVariety }}</span>
                }
              </div>

              <mat-chip-set class="chips-row">
                <mat-chip>
                  {{ ownershipKey(f.ownershipType) | t }}
                  @if (f.ownershipType === Ownership.RentedCash && f.annualRentCash) {
                    ({{ f.annualRentCash }} €)
                  }
                  @if (f.ownershipType === Ownership.RentedOilPerTree && f.rentOilKgPerTree) {
                    ({{ f.rentOilKgPerTree }} kg/🌳)
                  }
                </mat-chip>

                <mat-chip>
                  {{ (f.hasIrrigation ? 'fields.irrigatedBadge' : 'fields.rainFedBadge') | t }}
                </mat-chip>

                @if (f.wetWeatherAccess !== WetAccess.Unknown) {
                  <mat-chip [highlighted]="f.wetWeatherAccess === WetAccess.InaccessibleWhenWet || f.canExitDuringRain === false">
                    {{ wetAccessKey(f.wetWeatherAccess) | t }}
                  </mat-chip>
                }

                @if (f.hasLocation) {
                  <mat-chip><mat-icon matChipAvatar>wb_sunny</mat-icon> GPS</mat-chip>
                }
              </mat-chip-set>
            </mat-card-content>

            <mat-card-actions align="end">
              @if (f.myRole === AccessRole.Owner) {
                <button mat-icon-button color="warn" type="button" (click)="deleteField(f)" [attr.aria-label]="'common.delete' | t">
                  <mat-icon>delete</mat-icon>
                </button>
              }
              @if (f.myRole >= AccessRole.Editor) {
                <a mat-button [routerLink]="['/fields', f.id, 'edit']">{{ 'common.edit' | t }}</a>
              }
              <a mat-flat-button [routerLink]="['/fields', f.id]">{{ 'app.nav.overview' | t }}</a>
            </mat-card-actions>
          </mat-card>
        }
      </div>
    </div>
  `,
  styles: [`
    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 24px;
    }
    .header-row h1 {
      margin: 0 0 4px;
      font-weight: 500;
    }
    .subtitle {
      margin: 0;
      color: #526050;
    }
    .empty-card {
      padding: 24px;
      text-align: center;
    }
    .fields-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 16px;
    }
    .metrics-row {
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
      margin: 12px 0;
      font-size: 15px;
    }
    .chips-row {
      margin-top: 8px;
    }
    .filter-bar {
      margin-bottom: 16px;
      overflow-x: auto;
    }
  `]
})
export class FieldsListComponent implements OnInit {
  private readonly fieldsService = inject(FieldsService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly i18n = inject(I18nService);

  readonly AccessRole = FieldAccessRole;
  readonly Ownership = FieldOwnershipType;
  readonly WetAccess = WetWeatherAccess;

  readonly loading = signal(true);
  readonly fields = signal<FieldSummaryDto[]>([]);
  readonly ownershipFilter = signal<'all' | 'owned' | 'rented' | 'misaka'>('all');

  readonly filteredFields = computed(() => {
    const mode = this.ownershipFilter();
    const list = this.fields();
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

  ngOnInit(): void {
    this.fieldsService.getMyFields().subscribe({
      next: list => {
        this.fields.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  deleteField(field: FieldSummaryDto): void {
    const ref = this.dialog.open(DeleteFieldDialogComponent, {
      data: { fieldName: field.name },
      disableClose: true
    });

    ref.afterClosed().subscribe(confirmed => {
      if (confirmed) {
        this.fieldsService.delete(field.id).subscribe(() => {
          this.fields.update(prev => prev.filter(item => item.id !== field.id));
          this.snackBar.open(this.i18n.translate('fields.deleteSuccess'), 'OK', { duration: 3000 });
        });
      }
    });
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

  wetAccessKey(access: WetWeatherAccess): string {
    switch (access) {
      case WetWeatherAccess.AllWeather:
        return 'fields.wetAllWeather';
      case WetWeatherAccess.NeedsDryingAfterRain:
        return 'fields.wetWaitDry';
      case WetWeatherAccess.InaccessibleWhenWet:
        return 'fields.wetInaccessible';
      default:
        return 'common.unknown';
    }
  }
}
