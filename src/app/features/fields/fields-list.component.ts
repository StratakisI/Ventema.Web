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
  templateUrl: './fields-list.component.html',
  styleUrl: './fields-list.component.scss'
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
