import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsArray, IsBoolean, IsEnum, IsInt, IsNumber, IsOptional, IsString, Min, Max } from "class-validator";
import { EmploymentType, JobStatus, CandidateStage, TaskType, TaskPriority, TaskStatus } from "@prisma/client";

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
  @ApiPropertyOptional() @IsOptional() @IsString() resumeFileName?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) currentSalary?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() portfolioUrl?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) skills?: string[];
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) tags?: string[];
  @ApiPropertyOptional() @IsOptional() @IsString() visaStatus?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() workAuthorized?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() recruiterId?: string;
}

export class CandidateEducationDto {
  @ApiPropertyOptional() @IsOptional() @IsString() id?: string;
  @ApiProperty() @IsString() institution!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() degree?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() fieldOfStudy?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() startYear?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() endYear?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() grade?: string;
}

export class CandidateExperienceDto {
  @ApiPropertyOptional() @IsOptional() @IsString() id?: string;
  @ApiProperty() @IsString() company!: string;
  @ApiProperty() @IsString() title!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() location?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() startDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() endDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isCurrent?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
}

export class CandidateCertificationDto {
  @ApiPropertyOptional() @IsOptional() @IsString() id?: string;
  @ApiProperty() @IsString() name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() issuer?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() issuedDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() expiryDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() credentialId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() credentialUrl?: string;
}

export class UpsertRecruiterTaskDto {
  @ApiProperty() @IsString() title!: string;
  @ApiProperty({ enum: TaskType }) @IsEnum(TaskType) type!: TaskType;
  @ApiProperty({ enum: TaskPriority }) @IsEnum(TaskPriority) priority!: TaskPriority;
  @ApiPropertyOptional({ enum: TaskStatus }) @IsOptional() @IsEnum(TaskStatus) status?: TaskStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() dueDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() candidateId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() assigneeId?: string;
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
