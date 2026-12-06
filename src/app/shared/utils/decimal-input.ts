import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export interface DecimalValidatorOptions {
  required?: boolean;
  min?: number;
  max?: number;
  maxDecimals?: number;
}

/**
 * Parses localized decimal strings consistently across Greek/EU (`1.000,12` or `12,5`)
 * and US/invariant (`1,000.12` or `12.5`) formats into a standard JS number.
 * Returns `null` for empty input, or `NaN` for invalid syntax.
 */
export function parseLocalizedDecimal(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : Number.NaN;

  const trimmed = String(raw).trim().replace(/\s+/g, '');
  if (trimmed === '') return null;

  // Reject anything containing invalid characters
  if (!/^-?[\d.,]+$/.test(trimmed)) return Number.NaN;

  const hasDot = trimmed.includes('.');
  const hasComma = trimmed.includes(',');

  let normalized = trimmed;

  if (hasDot && hasComma) {
    const lastDot = trimmed.lastIndexOf('.');
    const lastComma = trimmed.lastIndexOf(',');
    if (lastComma > lastDot) {
      // European format: 1.000,12 -> remove dots, replace comma with dot
      if (!/^-?\d{1,3}(\.\d{3})*(,\d+)?$/.test(trimmed)) return Number.NaN;
      normalized = trimmed.replace(/\./g, '').replace(',', '.');
    } else {
      // US format: 1,000.12 -> remove commas
      if (!/^-?\d{1,3}(,\d{3})*(\.\d+)?$/.test(trimmed)) return Number.NaN;
      normalized = trimmed.replace(/,/g, '');
    }
  } else if (hasComma) {
    // Only commas: allow a single decimal comma (12,50), reject multiple commas (12,5,0)
    const parts = trimmed.split(',');
    if (parts.length > 2) return Number.NaN;
    normalized = trimmed.replace(',', '.');
  } else if (hasDot) {
    // Only dots: allow a single decimal dot (12.50), reject multiple dots (12.5.0)
    const parts = trimmed.split('.');
    if (parts.length > 2) return Number.NaN;
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export function decimalValidator(options: DecimalValidatorOptions = {}): ValidatorFn {
  const maxDecimals = options.maxDecimals ?? 2;

  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;
    if (value === null || value === undefined || String(value).trim() === '') {
      return options.required ? { required: true } : null;
    }

    const parsed = parseLocalizedDecimal(value);
    if (parsed === null || Number.isNaN(parsed)) {
      return { invalidDecimal: true };
    }

    // Check decimal scale against normalized string
    const rawStr = String(value).trim();
    const lastSep = Math.max(rawStr.lastIndexOf(','), rawStr.lastIndexOf('.'));
    if (lastSep !== -1) {
      const decimalsPart = rawStr.slice(lastSep + 1);
      if (decimalsPart.length > maxDecimals) {
        return { maxDecimals: { max: maxDecimals, actual: decimalsPart.length } };
      }
    }

    if (options.min !== undefined && parsed < options.min) {
      return { min: { min: options.min, actual: parsed } };
    }

    if (options.max !== undefined && parsed > options.max) {
      return { max: { max: options.max, actual: parsed } };
    }

    return null;
  };
}
