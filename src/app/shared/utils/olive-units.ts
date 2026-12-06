export const OIL_DENSITY_KG_PER_LITER = 0.916;
export const STANDARD_TIN_WEIGHT_KG = 16.0;
export const SQ_METERS_PER_STREMMA = 1000.0;

export function oilKgToLiters(oilKg: number): number {
  return Math.round((oilKg / OIL_DENSITY_KG_PER_LITER) * 100) / 100;
}

export function oilLitersToKg(liters: number): number {
  return Math.round(liters * OIL_DENSITY_KG_PER_LITER * 100) / 100;
}

export function oilKgToTins(oilKg: number, tinWeightKg = STANDARD_TIN_WEIGHT_KG): number {
  return tinWeightKg <= 0 ? 0 : Math.round((oilKg / tinWeightKg) * 100) / 100;
}

export function sqMetersToStremmata(squareMeters: number): number {
  return Math.round((squareMeters / SQ_METERS_PER_STREMMA) * 1000) / 1000;
}
