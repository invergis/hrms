import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsArray, IsBoolean, IsEnum, IsNumber, IsOptional, IsString, Min } from "class-validator";
import { MarketingStatus, PayType, WorkModePreference } from "@prisma/client";

export class UpsertConsultantDto {
  // --- Basic information ---
  @ApiPropertyOptional() @IsOptional() @IsString() consultantCode?: string;
  @ApiProperty() @IsString() firstName!: string;
  @ApiProperty() @IsString() lastName!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() dob?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() gender?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() email?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() mobile?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() alternatePhone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() linkedinUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() address?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() city?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() state?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() zipCode?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) preferredLocations?: string[];
  @ApiPropertyOptional() @IsOptional() @IsBoolean() willingToRelocate?: boolean;
  @ApiPropertyOptional({ enum: WorkModePreference }) @IsOptional() @IsEnum(WorkModePreference) workModePreference?: WorkModePreference;

  // --- Employment ---
  @ApiPropertyOptional() @IsOptional() @IsString() employmentStatus?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() benchSince?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() availableFrom?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() recruiterId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() accountManagerId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() currentEmployer?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() currentClientId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() currentVendorId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() currentProject?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() projectEndDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() lastWorkingDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() employmentNotes?: string;

  // --- Visa & immigration ---
  @ApiPropertyOptional() @IsOptional() @IsString() visaType?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() visaNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() visaExpiry?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() passportNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() passportExpiry?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() i94Expiry?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() eadExpiry?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() optExpiry?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() stemOptExpiry?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() h1bValidity?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() priorityDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() workAuthorization?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() sponsorshipRequired?: boolean;

  // --- Technical profile ---
  @ApiPropertyOptional() @IsOptional() @IsString() primarySkill?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) secondarySkills?: string[];
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) technologyStack?: string[];
  @ApiPropertyOptional({ description: "[{ skill, level, years }]" }) @IsOptional() skillMatrix?: unknown;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) totalExperience?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) usExperience?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() domainExperience?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() education?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) preferredRoles?: string[];

  // --- Rates ---
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) currentRate?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) expectedRate?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) minimumRate?: number;
  @ApiPropertyOptional({ enum: PayType }) @IsOptional() @IsEnum(PayType) payType?: PayType;
  @ApiPropertyOptional() @IsOptional() @IsString() currency?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) billRate?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) payRate?: number;

  // --- Marketing ---
  @ApiPropertyOptional({ enum: MarketingStatus }) @IsOptional() @IsEnum(MarketingStatus) marketingStatus?: MarketingStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() resumeUpdatedAt?: string;
}

export class BulkImportConsultantsDto {
  @ApiProperty({ type: [UpsertConsultantDto] })
  @IsArray()
  consultants!: UpsertConsultantDto[];
}
