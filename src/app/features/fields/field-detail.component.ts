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
  templateUrl: './field-detail.component.html',
  styleUrl: './field-detail.component.scss'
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
