import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

export interface DeleteFieldDialogData {
  fieldName: string;
}

@Component({
  selector: 'app-delete-field-dialog',
  standalone: true,
  imports: [
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    TranslatePipe
  ],
  template: `
    @if (step() === 1) {
      <h2 mat-dialog-title class="title-row">
        <mat-icon color="warn">warning</mat-icon>
        <span>{{ 'fields.deleteTitle' | t }}</span>
      </h2>

      <mat-dialog-content class="dialog-stack">
        <div class="danger-box">
          {{ 'fields.deleteWarning' | t }}
        </div>

        <p class="prompt-text">
          {{ 'fields.deleteTypePrompt' | t }}
          <strong>{{ data.fieldName }}</strong>
        </p>

        <mat-form-field appearance="outline" class="full-width">
          <input
            matInput
            [(ngModel)]="typedName"
            [placeholder]="data.fieldName"
            autocomplete="off" />
        </mat-form-field>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="dialogRef.close(false)">
          {{ 'common.cancel' | t }}
        </button>
        <button
          mat-flat-button
          color="warn"
          type="button"
          [disabled]="typedName.trim() !== data.fieldName"
          (click)="step.set(2)">
          {{ 'fields.deleteStep1Btn' | t }}
        </button>
      </mat-dialog-actions>
    } @else {
      <h2 mat-dialog-title class="title-row">
        <mat-icon color="warn">delete_forever</mat-icon>
        <span>{{ 'fields.deleteFinalTitle' | t }}</span>
      </h2>

      <mat-dialog-content class="dialog-stack">
        <p class="final-text">
          {{ 'fields.deleteFinalMessage' | t }}
        </p>
        <div class="target-name">{{ data.fieldName }}</div>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="step.set(1)">
          {{ 'common.back' | t }}
        </button>
        <button
          mat-flat-button
          color="warn"
          type="button"
          (click)="dialogRef.close(true)">
          {{ 'fields.deleteConfirmBtn' | t }}
        </button>
      </mat-dialog-actions>
    }
  `,
  styles: [`
    .title-row {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;
    }
    .dialog-stack {
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 280px;
      max-width: 460px;
    }
    .danger-box {
      background: #fdf2f2;
      border: 1px solid #f5c2c2;
      color: #9e1c1c;
      border-radius: 6px;
      padding: 12px;
      font-size: 14px;
      line-height: 1.45;
    }
    .prompt-text, .final-text {
      margin: 0;
      font-size: 14px;
      line-height: 1.45;
    }
    .full-width {
      width: 100%;
    }
    .target-name {
      font-weight: 600;
      font-size: 16px;
      padding: 8px 12px;
      background: #f5f7f4;
      border: 1px solid #dce4d9;
      border-radius: 6px;
    }
  `]
})
export class DeleteFieldDialogComponent {
  readonly dialogRef = inject(MatDialogRef<DeleteFieldDialogComponent>);
  readonly data = inject<DeleteFieldDialogData>(MAT_DIALOG_DATA);

  readonly step = signal<1 | 2>(1);
  typedName = '';
}
