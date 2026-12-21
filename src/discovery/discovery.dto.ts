import { IsIn, IsOptional, IsBoolean, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';

export const discoveryCities = ['karachi', 'lahore', 'dubai', 'manchester'] as const;
export const discoveryCategories = ['clinic', 'dentist', 'estate_agent', 'hotel'] as const;

export class DiscoverySearchDto {
  @IsIn(discoveryCities)
  city!: (typeof discoveryCities)[number];

  @IsIn(discoveryCategories)
  category!: (typeof discoveryCategories)[number];
}

export class DiscoveryResearchDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  companyName!: string;

  @IsUrl({ require_protocol: true, protocols: ['http', 'https'] })
  @MaxLength(500)
  website!: string;
}

export class TavilyDiscoveryDto {
  @IsOptional() @IsString() @MaxLength(450)
  brief?: string;

  @IsOptional() @IsBoolean()
  includeMap?: boolean;
  @IsString() @MinLength(2) @MaxLength(100)
  industry!: string;
  @IsString() @MinLength(2) @MaxLength(80)
  city!: string;
  @IsString() @MinLength(2) @MaxLength(80)
  region!: string;
  @IsString() @MinLength(2) @MaxLength(80)
  country!: string;
}

export class LocalDiscoveryDto {
  @IsOptional() @IsBoolean()
  researchListing?: boolean;
  @IsOptional() @IsBoolean()
  autoReview?: boolean;
  @IsOptional() @IsString() @MaxLength(450)
  brief?: string;
  @IsString() @MinLength(2) @MaxLength(100)
  industry!: string;
  @IsString() @MinLength(2) @MaxLength(80)
  city!: string;
  @IsOptional() @IsString() @MaxLength(80)
  region?: string;
  @IsString() @MinLength(2) @MaxLength(80)
  country!: string;
}
