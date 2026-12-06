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
  templateUrl: './delete-field-dialog.component.html',
  styleUrl: './delete-field-dialog.component.scss'
})
export class DeleteFieldDialogComponent {
  readonly dialogRef = inject(MatDialogRef<DeleteFieldDialogComponent>);
  readonly data = inject<DeleteFieldDialogData>(MAT_DIALOG_DATA);

  readonly step = signal<1 | 2>(1);
  typedName = '';
}
