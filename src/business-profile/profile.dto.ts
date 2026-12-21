import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class ProfileDto {
  @IsOptional() @IsIn(["ollama", "openai"])
  draftProvider?: "ollama" | "openai";

  @IsOptional() @IsString() @MaxLength(6000)
  knowledgeNotes?: string | null;

  @IsOptional() @IsUrl({ require_protocol: true, protocols: ["https"], disallow_auth: true }) @MaxLength(500)
  bookingUrl?: string | null;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  companyName!: string;

  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  description!: string;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  website?: string | null;

  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  targetGeographies!: string[];

  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  targetIndustries!: string[];

  @IsOptional()
  @IsInt()
  @Min(1)
  employeeMin?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  employeeMax?: number | null;

  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  decisionMakerTitles!: string[];

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  exclusionNotes?: string | null;
}
