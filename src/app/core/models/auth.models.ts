export enum ProducerTaxRegime {
  Private = 0,
  SpecialRegime = 1,
  StandardRegime = 2
}

export interface UserProfileDto {
  id: string;
  email: string;
  displayName: string;
  preferredLanguage: 'el' | 'en';
  taxRegime: ProducerTaxRegime;
  defaultVatRate: number;
  suggestedVatRate: number;
  defaultSackWeightKg: number;
  defaultCrateWeightKg: number;
}

export interface AuthResponseDto {
  accessToken: string;
  accessTokenExpiresAtUtc: string;
  user: UserProfileDto;
}

export interface UpdateProfileRequest {
  displayName: string;
  preferredLanguage: 'el' | 'en';
  taxRegime: ProducerTaxRegime;
  defaultVatRate: number;
  defaultSackWeightKg: number;
  defaultCrateWeightKg: number;
}
