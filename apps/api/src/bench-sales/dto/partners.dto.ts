import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsArray, IsBoolean, IsEnum, IsInt, IsNumber, IsOptional, IsString, Min } from "class-validator";
import { PartnerStatus, RequirementStatus, RequirementPriority, EmploymentType } from "@prisma/client";

export class UpsertVendorDto {
  @ApiPropertyOptional() @IsOptional() @IsString() vendorCode?: string;
  @ApiProperty() @IsString() name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() contactName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() email?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() website?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() address?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() city?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() state?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() country?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() taxId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() paymentTerms?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isPrimeVendor?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() vendorType?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() agreementStart?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() agreementEnd?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) preferredTechnologies?: string[];
  @ApiProperty({ enum: PartnerStatus }) @IsEnum(PartnerStatus) status!: PartnerStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}

export class UpsertClientDto {
  @ApiPropertyOptional() @IsOptional() @IsString() clientCode?: string;
  @ApiProperty() @IsString() name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() endClient?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() hiringManager?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() billingAddress?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() industry?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() contactName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() email?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() website?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() address?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() city?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() state?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() country?: string;
  @ApiProperty({ enum: PartnerStatus }) @IsEnum(PartnerStatus) status!: PartnerStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}

export class UpsertRequirementDto {
  @ApiPropertyOptional() @IsOptional() @IsString() requirementCode?: string;
  @ApiProperty() @IsString() title!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() clientId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() vendorId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() location?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() workMode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() duration?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) positions?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() primarySkill?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) skills?: string[];
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) experienceYears?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) maxBillRate?: number;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) visaRestrictions?: string[];
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() receivedDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() closingDate?: string;
  @ApiProperty({ enum: RequirementStatus }) @IsEnum(RequirementStatus) status!: RequirementStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() endClient?: string;
  @ApiPropertyOptional({ enum: EmploymentType }) @IsOptional() @IsEnum(EmploymentType) employmentType?: EmploymentType;
  @ApiPropertyOptional({ enum: RequirementPriority }) @IsOptional() @IsEnum(RequirementPriority) priority?: RequirementPriority;
  @ApiPropertyOptional() @IsOptional() @IsString() recruiterId?: string;
}
