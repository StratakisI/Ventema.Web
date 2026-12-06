import { FieldOwnershipType, StakeholderRelationship } from './field.models';

export interface ExpenseBreakdownDto {
  harvestLaborCost: number;
  millCashFees: number;
  fertilizerCost: number;
  pestAndWeedSprayCost: number;
  tillageCost: number;
  pruningAndOtherCost: number;
  irrigationCost: number;
  rentCashCost: number;
  totalCashExpenses: number;
  imputedFamilyLaborCost: number;
  totalEconomicCost: number;
}

export interface FieldSeasonAnalyticsDto {
  fieldId: string;
  fieldName: string;
  ownershipType: FieldOwnershipType;
  rentOilPaidKg: number;
  yourOilSharePercent: number;
  yourExpenseSharePercent: number;
  yourNetOilKg: number;
  yourNetOilLiters: number;
  yourNetOilTins: number;
  yourCashExpenses: number;
  yourCashBreakEvenPerKgOil: number | null;
  areaStremmata: number | null;
  totalTrees: number | null;
  harvestedOlivesKg: number;
  sacksCount: number;
  distinctHarvestDays: number;
  harvestPaceKgPerWorkerDay: number | null;
  grossOilKg: number;
  netOilKg: number;
  netOilLiters: number;
  netOilTins: number;
  extractionYieldPercent: number | null;
  bestAcidityPercent: number | null;
  olivesKgPerTree: number | null;
  netOilKgPerTree: number | null;
  netOilKgPerStremma: number | null;
  expenses: ExpenseBreakdownDto;
  cashBreakEvenPerKgOil: number | null;
  economicBreakEvenPerKgOil: number | null;
  dataCompletenessPercent: number;
  missingHintCodes: string[];
}

export interface MillAnalyticsDto {
  seasonMillId: string | null;
  millName: string;
  batchesCount: number;
  olivesPressedKg: number;
  grossOilKg: number;
  netOilKg: number;
  netOilLiters: number;
  netOilTins: number;
  averageYieldPercent: number | null;
  averageAcidityPercent: number | null;
  bestAcidityPercent: number | null;
  millRetainedOilKg: number;
  millCashFees: number;
}

export interface SeasonAnalyticsDashboardDto {
  seasonId: string;
  seasonName: string;
  assumedFamilyDailyWage: number;
  overallCompletenessPercent: number;
  missingHintCodes: string[];
  totalHarvestedOlivesKg: number;
  totalGrossOilKg: number;
  totalNetOilKg: number;
  totalNetOilLiters: number;
  totalNetOilTins: number;
  totalOilRentPaidKg: number;
  totalMisakaPartnerOilKg: number;
  yourNetOilShareKg: number;
  yourNetOilShareLiters: number;
  yourNetOilShareTins: number;
  overallExtractionYieldPercent: number | null;
  totalOilSoldKg: number;
  remainingUnsoldOilKg: number;
  yourRemainingUnsoldOilKg: number;
  totalSalesRevenueNet: number;
  totalSalesVat: number;
  totalSalesRevenueGross: number;
  expenses: ExpenseBreakdownDto;
  yourCashExpenses: number;
  overallCashBreakEvenPerKgOil: number | null;
  yourCashBreakEvenPerKgOil: number | null;
  overallEconomicBreakEvenPerKgOil: number | null;
  realizedCashNetProfit: number;
  yourRealizedNetProfit: number;
  realizedEconomicNetProfit: number;
  fields: FieldSeasonAnalyticsDto[];
  byMill: MillAnalyticsDto[];
}

export interface SeasonTrendPointDto {
  seasonId: string;
  seasonName: string;
  startYear: number;
  harvestedOlivesKg: number;
  netOilKg: number;
  yieldPercent: number | null;
  cashExpenses: number;
  revenueNet: number;
  netOilKgChangePercent: number | null;
  alternateBearingSwing: boolean;
}

export interface MultiSeasonTrendsDto {
  seasons: SeasonTrendPointDto[];
  alternateBearingPatternDetected: boolean;
}

export interface SettlementPartyDto {
  stakeholderId: string | null;
  userId: string | null;
  displayName: string;
  isOwner: boolean;
  relationshipType: StakeholderRelationship;
  oilSharePercent: number;
  expenseSharePercent: number;
  oilEntitlementKg: number;
  oilEntitlementLiters: number;
  oilEntitlementTins: number;
  salesRevenueShareNet: number;
  expenseShareAmount: number;
  netPositionOnSoldOil: number;
}

export interface FieldSettlementReportDto {
  fieldId: string;
  fieldName: string;
  seasonId: string;
  seasonName: string;
  netOilKg: number;
  oilSoldKg: number;
  salesRevenueNet: number;
  totalCashExpenses: number;
  sharesAreComplete: boolean;
  parties: SettlementPartyDto[];
}
