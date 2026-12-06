import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { FieldsService } from '../../core/services/fields.service';
import { I18nService } from '../../core/i18n/i18n.service';

@Component({
  selector: 'app-accept-field-invite',
  standalone: true,
  imports: [MatSnackBarModule],
  template: `<div class="page-container"><p>...</p></div>`
})
export class AcceptFieldInviteComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fieldsService = inject(FieldsService);
  private readonly i18n = inject(I18nService);
  private readonly snackBar = inject(MatSnackBar);

  ngOnInit(): void {
    const token = this.route.snapshot.paramMap.get('token');
    if (!token) {
      void this.router.navigate(['/fields']);
      return;
    }

    this.fieldsService.acceptInvitation(token).subscribe({
      next: field => {
        this.snackBar.open(this.i18n.translate('fields.inviteAccepted'), 'OK', { duration: 3000 });
        void this.router.navigate(['/fields', field.id]);
      },
      error: () => void this.router.navigate(['/fields'])
    });
  }
}
