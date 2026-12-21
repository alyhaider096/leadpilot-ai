import { EvidenceConfidence, LeadStatus } from '@prisma/client';
import {
  IsEnum, IsArray, ArrayMaxSize,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateLeadDto {
  @IsOptional() @IsString() @MaxLength(120)
  targetIndustry?: string;

  @IsOptional() @IsString() @MaxLength(120)
  targetGeography?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(180)
  companyName!: string;

  @IsOptional()
  @IsUrl({ require_protocol: true, protocols: ["http","https"] })
  website?: string;

  @IsOptional()
  @Matches(/^[a-z0-9.-]+\.[a-z]{2,}$/i)
  domain?: string;

  @IsUrl({ require_protocol: true, protocols: ["http","https"] })
  sourceUrl!: string;

  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  observation!: string;

  @IsOptional() @IsArray() @ArrayMaxSize(3)
  excerpts?: unknown[];

  @IsEnum(EvidenceConfidence)
  confidence!: EvidenceConfidence;
}

export class UpdateLeadDto {
  @IsEnum(LeadStatus)
  status!: LeadStatus;
}
