import {
  FieldOwnershipType,
  FieldWeatherAdvisoryLevel,
  RoadAccessType,
  WetWeatherAccess
} from './field.models';

export enum SeasonStatus {
  Active = 0,
  Closed = 1
}

export enum FieldPlanStatus {
  Planned = 0,
  InProgress = 1,
  Paused = 2,
  Completed = 3
}

export enum HarvestContainerType {
  Sack = 0,
  CrateBasket = 1,
  Trailer = 2
}

export enum MillPaymentMethod {
  OilRetention = 0,
  Cash = 1,
  Mixed = 2
}

export enum OilQualityGrade {
  Unknown = 0,
  ExtraVirgin = 1,
  Virgin = 2,
  Lampante = 3
}

export enum ExtractionTemperatureClass {
  Unknown = 0,
  ColdExtraction = 1,
  Standard = 2
}

export enum MillAllocationMode {
  SingleField = 0,
  ProportionalMultiField = 1,
  SeasonUnallocated = 2
}

export interface HarvestSeasonDto {
  id: string;
  ownerId: string;
  ownerName: string;
  isOwner: boolean;
  name: string;
  startYear: number;
  endYear: number;
  status: SeasonStatus;
  notes: string | null;
}

export interface SeasonFieldPlanDto {
  id: string;
  seasonId: string;
  fieldId: string;
  fieldName: string;
  areaStremmata: number | null;
  totalTreeCount: number | null;
  priorityOrder: number;
  plannedStartDate: string | null;
  status: FieldPlanStatus;
  estimatedSacks: number | null;
  loggedSacksCount: number;
  loggedTotalOlivesKg: number;
  distinctHarvestDays: number;
  roadAccessType: RoadAccessType;
  wetWeatherAccess: WetWeatherAccess;
  canExitDuringRain: boolean | null;
  weatherAdvisoryLevel: FieldWeatherAdvisoryLevel;
  weatherAdvisoryCode: string;
  suggestWeatherSwap: boolean;
  notes: string | null;
}

export interface HarvestLogDto {
  id: string;
  seasonId: string;
  fieldId: string;
  fieldName: string;
  loggedByUserId: string;
  loggedByName: string;
  harvestDate: string;
  crewName: string | null;
  containerType: HarvestContainerType;
  containerCount: number;
  unitWeightKg: number | null;
  estimatedTotalKg: number | null;
  daysCount: number;
  workersCount: number | null;
  hasPaidWorkers: boolean;
  paidWorkerDays: number | null;
  laborTotalCost: number | null;
  unpaidFamilyWorkerDays: number | null;
  notes: string | null;
}

export interface FieldHarvestRollupDto {
  fieldId: string;
  fieldName: string;
  entriesCount: number;
  distinctDays: number;
  totalSacks: number;
  totalCrates: number;
  totalTrailers: number;
  totalEstimatedKg: number;
  totalPaidWorkerDays: number;
  totalLaborCost: number;
  totalUnpaidFamilyDays: number;
}

export interface SeasonHarvestOverviewDto {
  seasonId: string;
  totalEstimatedKg: number;
  totalSacks: number;
  totalCrates: number;
  totalTrailers: number;
  totalPaidWorkerDays: number;
  totalLaborCost: number;
  distinctHarvestDays: number;
  byField: FieldHarvestRollupDto[];
  entries: HarvestLogDto[];
}

export interface UpsertHarvestLogPayload {
  fieldId: string;
  harvestDate: string;
  containerType: HarvestContainerType;
  containerCount: number;
  unitWeightKg: number | null;
  estimatedTotalKg: number | null;
  crewName: string | null;
  daysCount: number;
  workersCount: number | null;
  hasPaidWorkers: boolean;
  paidWorkerDays: number | null;
  laborTotalCost: number | null;
  unpaidFamilyWorkerDays: number | null;
  notes: string | null;
}

export interface SeasonMillDto {
  id: string;
  seasonId: string;
  name: string;
  location: string | null;
  defaultPaymentMethod: MillPaymentMethod;
  defaultRetainedPercent: number | null;
  defaultCashRatePerKgOlives: number | null;
  defaultCashVatRate: number;
  defaultExtractionTempClass: ExtractionTemperatureClass;
  notes: string | null;
}

export interface UpsertSeasonMillPayload {
  name: string;
  location: string | null;
  defaultPaymentMethod: MillPaymentMethod;
  defaultRetainedPercent: number | null;
  defaultCashRatePerKgOlives: number | null;
  defaultCashVatRate: number;
  defaultExtractionTempClass: ExtractionTemperatureClass;
  notes: string | null;
}

export interface MillBatchFieldDto {
  id: string;
  fieldId: string;
  fieldName: string;
  sharePercent: number;
  allocatedOlivesKg: number;
  allocatedGrossOilKg: number;
  allocatedNetOilKg: number;
  allocatedNetOilLiters: number;
  allocatedNetOilTins: number;
  allocatedCashFee: number;
}

export interface MillBatchDto {
  id: string;
  seasonId: string;
  seasonMillId: string | null;
  millDate: string;
  millName: string | null;
  olivesWeightKg: number;
  oilProducedKg: number;
  oilProducedLiters: number;
  oilProducedTins: number;
  yieldPercent: number;
  paymentMethod: MillPaymentMethod;
  millRetainedOilKg: number;
  millRetainedPercent: number | null;
  millCashFeeNet: number;
  millCashVatAmount: number;
  millCashFeeTotal: number;
  netOilReceivedKg: number;
  netOilReceivedLiters: number;
  netOilReceivedTins: number;
  qualityGrade: OilQualityGrade;
  acidityPercent: number | null;
  extractionTempClass: ExtractionTemperatureClass;
  extractionTempCelsius: number | null;
  allocationMode: MillAllocationMode;
  notes: string | null;
  allocations: MillBatchFieldDto[];
}

export interface SeasonMillOverviewDto {
  seasonId: string;
  totalOlivesPressedKg: number;
  totalGrossOilKg: number;
  totalNetOilKg: number;
  totalNetOilLiters: number;
  totalNetOilTins: number;
  averageYieldPercent: number;
  totalMillRetainedOilKg: number;
  totalMillCashFees: number;
  batches: MillBatchDto[];
}

export interface UpsertMillBatchPayload {
  millDate: string;
  millName: string | null;
  olivesWeightKg: number;
  oilProducedKg: number;
  paymentMethod: MillPaymentMethod;
  millRetainedOilKg: number;
  millRetainedPercent: number | null;
  millCashFeeNet: number;
  millCashVatAmount: number;
  qualityGrade: OilQualityGrade;
  acidityPercent: number | null;
  extractionTempClass: ExtractionTemperatureClass;
  extractionTempCelsius: number | null;
  allocationMode: MillAllocationMode;
  fieldAllocations: { fieldId: string; customSharePercent?: number | null }[];
  notes: string | null;
  seasonMillId?: string | null;
}

export enum CareCategory {
  Fertilizer = 0,
  PestSpray = 1,
  MechanicalTillage = 2,
  WeedSpray = 3,
  Pruning = 4,
  OtherExpense = 99
}

export enum TillageSubType {
  None = 0,
  Orgoma = 1,
  Kaliergitis = 2,
  Freza = 3,
  Aletri = 4,
  Other = 99
}

export enum WaterSourceType {
  Irrigation = 0,
  Rainfall = 1
}

export enum OilBuyerType {
  Private = 0,
  Wholesale = 1,
  Cooperative = 2,
  RetailTin = 3
}

export interface FieldCareLogDto {
  id: string;
  seasonId: string;
  fieldId: string;
  fieldName: string;
  category: CareCategory;
  tillageSubType: TillageSubType;
  performedAt: string;
  productName: string | null;
  targetPestOrPurpose: string | null;
  quantityApplied: number | null;
  quantityUnit: string | null;
  laborDays: number | null;
  netCost: number;
  vatRate: number;
  vatAmount: number;
  totalCost: number;
  notes: string | null;
}

export interface SeasonCareOverviewDto {
  seasonId: string;
  totalNetCost: number;
  totalVatAmount: number;
  totalGrossCost: number;
  fertilizerTotalCost: number;
  pestSprayTotalCost: number;
  tillageTotalCost: number;
  weedSprayTotalCost: number;
  pruningTotalCost: number;
  otherTotalCost: number;
  byField: {
    fieldId: string;
    fieldName: string;
    entriesCount: number;
    totalNetCost: number;
    totalVatAmount: number;
    totalGrossCost: number;
  }[];
  entries: FieldCareLogDto[];
}

export interface UpsertFieldCareLogPayload {
  fieldId: string;
  category: CareCategory;
  performedAt: string;
  tillageSubType: TillageSubType;
  productName: string | null;
  targetPestOrPurpose: string | null;
  quantityApplied: number | null;
  quantityUnit: string | null;
  laborDays: number | null;
  netCost: number;
  vatRate: number;
  notes: string | null;
}

export interface WaterLogDto {
  id: string;
  seasonId: string;
  fieldId: string;
  fieldName: string;
  sourceType: WaterSourceType;
  date: string;
  durationHours: number | null;
  waterVolumeCubicMeters: number | null;
  rainfallMm: number | null;
  cost: number | null;
  notes: string | null;
}

export interface SeasonWaterOverviewDto {
  seasonId: string;
  irrigationEventsCount: number;
  totalIrrigationHours: number;
  totalIrrigatedCubicMeters: number;
  totalIrrigationCost: number;
  rainEventsCount: number;
  totalRainfallMm: number;
  entries: WaterLogDto[];
}

export interface UpsertWaterLogPayload {
  fieldId: string;
  sourceType: WaterSourceType;
  date: string;
  durationHours: number | null;
  waterVolumeCubicMeters: number | null;
  rainfallMm: number | null;
  cost: number | null;
  notes: string | null;
}

export interface OilSaleDto {
  id: string;
  seasonId: string;
  fieldId: string | null;
  fieldName: string | null;
  saleDate: string;
  buyerType: OilBuyerType;
  buyerName: string | null;
  quantityOilKg: number;
  quantityOilLiters: number;
  quantityOilTins: number;
  pricePerKgNet: number;
  subtotalNet: number;
  includesVat: boolean;
  vatRate: number;
  vatAmount: number;
  totalGross: number;
  notes: string | null;
}

export enum OilDistributionType {
  OilRent = 0,
  MisakaShare = 1
}

export interface OilDistributionDto {
  id: string;
  seasonId: string;
  fieldId: string;
  fieldName: string;
  distributionType: OilDistributionType;
  stakeholderId: string | null;
  recipientName: string | null;
  deliveryDate: string;
  quantityOilKg: number;
  quantityOilLiters: number;
  quantityOilTins: number;
  notes: string | null;
}

export interface FieldOilObligationDto {
  fieldId: string;
  fieldName: string;
  ownershipType: FieldOwnershipType;
  distributionType: OilDistributionType;
  stakeholderId: string | null;
  defaultRecipientName: string | null;
  owedOilKg: number;
  deliveredOilKg: number;
  pendingOilKg: number;
}

export interface CreateOilDistributionPayload {
  fieldId: string;
  distributionType: OilDistributionType;
  deliveryDate: string;
  quantityOilKg: number;
  stakeholderId?: string | null;
  recipientName?: string | null;
  notes?: string | null;
}

export interface SeasonSalesOverviewDto {
  seasonId: string;
  totalNetOilProducedKg: number;
  totalOilSoldKg: number;
  totalOilSoldLiters: number;
  totalOilSoldTins: number;
  remainingUnsoldOilKg: number;
  remainingUnsoldOilTins: number;
  weightedAvgPricePerKgNet: number;
  totalRevenueNet: number;
  totalVatCollected: number;
  totalRevenueGross: number;
  entries: OilSaleDto[];
  yourNetOilKg: number;
  yourRemainingUnsoldOilKg: number;
  yourRemainingUnsoldOilTins: number;
  oilRentOwedKg: number;
  oilRentDeliveredKg: number;
  misakaPartnerOilOwedKg: number;
  misakaPartnerOilDeliveredKg: number;
  obligations: FieldOilObligationDto[];
  distributions: OilDistributionDto[];
}

export interface UpsertOilSalePayload {
  saleDate: string;
  quantityOilKg: number;
  pricePerKgNet: number;
  buyerType: OilBuyerType;
  buyerName: string | null;
  fieldId: string | null;
  includesVat: boolean;
  vatRate: number | null;
  notes: string | null;
}
