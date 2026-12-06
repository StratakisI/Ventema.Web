export enum TreeAgeBracket {
  Unknown = 0,
  YoungUnder10 = 1,
  Productive10To50 = 2,
  Mature50To100 = 3,
  AncientOver100 = 4
}

export enum OlivePurpose {
  Oil = 0,
  Table = 1,
  Dual = 2
}

export enum TerrainType {
  Unknown = 0,
  Flat = 1,
  GentleSlope = 2,
  SteepHill = 3,
  Terraced = 4
}

export enum SoilType {
  Unknown = 0,
  Clay = 1,
  Sandy = 2,
  Loamy = 3,
  Calcareous = 4,
  Rocky = 5,
  Other = 99
}

export enum RoadAccessType {
  Unknown = 0,
  PavedRoad = 1,
  PassableRuralRoad = 2,
  Rough4x4Only = 3,
  FootpathOnly = 4
}

export enum WetWeatherAccess {
  Unknown = 0,
  AllWeather = 1,
  NeedsDryingAfterRain = 2,
  InaccessibleWhenWet = 3
}

export enum IrrigationMethod {
  None = 0,
  Drip = 1,
  MicroSprinkler = 2,
  Hose = 3,
  Other = 99
}

export enum LimiterType {
  None = 0,
  PressureCompensating = 1,
  StandardInline = 2,
  Adjustable = 3,
  Other = 99
}

export enum FieldOwnershipType {
  Owned = 0,
  RentedCash = 1,
  RentedOilPerTree = 2,
  Misaka = 3
}

export enum FieldAccessRole {
  Viewer = 0,
  Editor = 1,
  Owner = 2
}

export enum StakeholderRelationship {
  Owner = 0,
  Manager = 1,
  CoOwner = 2,
  FamilyHelper = 3
}

export enum FieldWeatherAdvisoryLevel {
  NoLocation = 0,
  Favorable = 1,
  CautionWetAccess = 2,
  HighRainOrMudTrapRisk = 3
}

export interface FieldTreeGroupDto {
  id: string;
  label: string;
  treeCount: number;
  ageBracket: TreeAgeBracket;
  plantingYear: number | null;
  variety: string | null;
  purpose: OlivePurpose;
}

export interface FieldTreeGroupInput {
  label: string;
  treeCount: number;
  ageBracket: TreeAgeBracket;
  plantingYear: number | null;
  variety: string | null;
  purpose: OlivePurpose;
}

export interface FieldStakeholderDto {
  id: string;
  userId: string | null;
  displayName: string;
  email: string | null;
  isRegisteredUser: boolean;
  invitationToken: string | null;
  accessRole: FieldAccessRole;
  relationshipType: StakeholderRelationship;
  netOilSharePercent: number;
  expenseSharePercent: number;
}

export interface FieldSummaryDto {
  id: string;
  name: string;
  ownerId: string;
  ownerName: string;
  myRole: FieldAccessRole;
  ownershipType: FieldOwnershipType;
  annualRentCash: number | null;
  rentOilKgPerTree: number | null;
  landlordName: string | null;
  areaStremmata: number | null;
  isAreaFromPolygon: boolean;
  hasLocation: boolean;
  pinLatitude: number | null;
  pinLongitude: number | null;
  totalTreeCount: number | null;
  primaryVariety: string | null;
  terrainType: TerrainType;
  roadAccessType: RoadAccessType;
  wetWeatherAccess: WetWeatherAccess;
  canExitDuringRain: boolean | null;
  hasIrrigation: boolean;
  stakeholderCount: number;
}

export interface FieldDetailDto {
  id: string;
  name: string;
  ownerId: string;
  ownerName: string;
  myRole: FieldAccessRole;
  ownershipType: FieldOwnershipType;
  annualRentCash: number | null;
  rentOilKgPerTree: number | null;
  landlordName: string | null;
  areaStremmata: number | null;
  isAreaFromPolygon: boolean;
  pinLatitude: number | null;
  pinLongitude: number | null;
  boundaryGeoJson: string | null;
  totalTreeCount: number | null;
  primaryAgeBracket: TreeAgeBracket;
  approximateAgeYears: number | null;
  primaryVariety: string | null;
  terrainType: TerrainType;
  soilType: SoilType;
  soilNotes: string | null;
  roadAccessType: RoadAccessType;
  wetWeatherAccess: WetWeatherAccess;
  canExitDuringRain: boolean | null;
  accessNotes: string | null;
  hasIrrigation: boolean;
  irrigationMethod: IrrigationMethod;
  hasLimiters: boolean;
  limiterType: LimiterType;
  limiterFlowLph: number | null;
  limitersPerTree: number | null;
  notes: string | null;
  treeGroups: FieldTreeGroupDto[];
  stakeholders: FieldStakeholderDto[];
}

export interface UpsertFieldPayload {
  name: string;
  areaStremmata: number | null;
  isAreaFromPolygon: boolean;
  pinLatitude: number | null;
  pinLongitude: number | null;
  boundaryGeoJson: string | null;
  totalTreeCount: number | null;
  primaryAgeBracket: TreeAgeBracket;
  approximateAgeYears: number | null;
  primaryVariety: string | null;
  terrainType: TerrainType;
  soilType: SoilType;
  soilNotes: string | null;
  roadAccessType: RoadAccessType;
  wetWeatherAccess: WetWeatherAccess;
  canExitDuringRain: boolean | null;
  accessNotes: string | null;
  hasIrrigation: boolean;
  irrigationMethod: IrrigationMethod;
  hasLimiters: boolean;
  limiterType: LimiterType;
  limiterFlowLph: number | null;
  limitersPerTree: number | null;
  notes: string | null;
  treeGroups: FieldTreeGroupInput[];
  ownershipType: FieldOwnershipType;
  annualRentCash: number | null;
  rentOilKgPerTree: number | null;
  landlordName: string | null;
}

export interface DailyForecastDto {
  date: string;
  minTempCelsius: number;
  maxTempCelsius: number;
  precipitationProbabilityPercent: number;
  precipitationMm: number;
  maxWindSpeedKmh: number;
}

export interface FieldWeatherForecastDto {
  fieldId: string;
  latitude: number | null;
  longitude: number | null;
  advisoryLevel: FieldWeatherAdvisoryLevel;
  advisoryCode: string;
  days: DailyForecastDto[];
}

export interface AddStakeholderRequest {
  externalName: string | null;
  email: string | null;
  accessRole: FieldAccessRole;
  relationshipType: StakeholderRelationship;
  netOilSharePercent: number;
  expenseSharePercent: number;
}
