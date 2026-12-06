import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../core/auth/auth.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { ProducerTaxRegime } from '../../core/models/auth.models';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-producer-profile',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatSnackBarModule,
    TranslatePipe
  ],
  templateUrl: './producer-profile.component.html',
  styleUrl: './producer-profile.component.scss'
})
export class ProducerProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly snackBar = inject(MatSnackBar);

  readonly TaxRegime = ProducerTaxRegime;
  readonly saving = signal(false);

  readonly form = this.fb.nonNullable.group({
    displayName: ['', [Validators.required, Validators.maxLength(150)]],
    preferredLanguage: ['el' as 'el' | 'en', [Validators.required]],
    taxRegime: [ProducerTaxRegime.Private, [Validators.required]],
    defaultVatRate: [0, [Validators.required, Validators.min(0), Validators.max(100)]],
    defaultSackWeightKg: [45, [Validators.required, Validators.min(1), Validators.max(200)]],
    defaultCrateWeightKg: [315, [Validators.required, Validators.min(1), Validators.max(1000)]]
  });

  ngOnInit(): void {
    const user = this.auth.currentUser();
    if (user) {
      this.form.patchValue({
        displayName: user.displayName,
        preferredLanguage: user.preferredLanguage,
        taxRegime: user.taxRegime,
        defaultVatRate: user.defaultVatRate,
        defaultSackWeightKg: user.defaultSackWeightKg,
        defaultCrateWeightKg: user.defaultCrateWeightKg
      });
    }
  }

  onTaxRegimeChanged(regime: ProducerTaxRegime): void {
    if (regime === ProducerTaxRegime.StandardRegime) {
      this.form.controls.defaultVatRate.setValue(13);
    } else if (regime === ProducerTaxRegime.SpecialRegime) {
      this.form.controls.defaultVatRate.setValue(6);
    } else {
      this.form.controls.defaultVatRate.setValue(0);
    }
  }

  save(): void {
    if (this.form.invalid) return;
    this.saving.set(true);

    this.auth.updateMyProfile(this.form.getRawValue()).subscribe({
      next: () => {
        this.saving.set(false);
        this.snackBar.open(this.i18n.translate('profile.savedSuccess'), 'OK', { duration: 3000 });
      },
      error: () => {
        this.saving.set(false);
      }
    });
  }
}
