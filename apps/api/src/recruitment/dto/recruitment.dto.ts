import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsInt, IsNumber, IsOptional, IsString, Min, Max } from "class-validator";
import { EmploymentType, JobStatus, CandidateStage } from "@prisma/client";

export class UpsertJobPostingDto {
  @ApiPropertyOptional() @IsOptional() @IsString() jobCode?: string;
  @ApiProperty() @IsString() title!: string;
  @ApiProperty() @IsString() department!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() location?: string;
  @ApiProperty({ enum: EmploymentType }) @IsEnum(EmploymentType) employment!: EmploymentType;
  @ApiProperty() @IsInt() @Min(1) openings!: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) salaryMin?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) salaryMax?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() requirements?: string;
  @ApiProperty({ enum: JobStatus }) @IsEnum(JobStatus) status!: JobStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() closingDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() hiringManagerId?: string;
}

export class UpsertCandidateDto {
  @ApiPropertyOptional() @IsOptional() @IsString() candidateCode?: string;
  @ApiProperty() @IsString() jobPostingId!: string;
  @ApiProperty() @IsString() name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() email?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() location?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() source?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() currentTitle?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() currentEmployer?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) yearsExperience?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) expectedSalary?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() noticePeriod?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() linkedinUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(5) rating?: number;
  @ApiPropertyOptional({ enum: CandidateStage }) @IsOptional() @IsEnum(CandidateStage) stage?: CandidateStage;
  @ApiPropertyOptional() @IsOptional() @IsString() resumeS3Key?: string;
}

export class MoveStageDto {
  @ApiProperty({ enum: CandidateStage }) @IsEnum(CandidateStage) toStage!: CandidateStage;
  @ApiPropertyOptional() @IsOptional() @IsString() note?: string;
  @ApiPropertyOptional({ description: "Required when moving to REJECTED." }) @IsOptional() @IsString() rejectedReason?: string;
}

export class HireCandidateDto {
  @ApiProperty() @IsString() employeeCode!: string;
  @ApiProperty() @IsString() startDate!: string;
  @ApiProperty() @IsNumber() @Min(0) annualSalary!: number;
  @ApiPropertyOptional() @IsOptional() @IsString() title?: string;
}
