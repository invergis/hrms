import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsInt, IsNumber, IsOptional, IsString, Min } from "class-validator";
import { SubmissionStatus, InterviewType, InterviewResult } from "@prisma/client";

export class UpsertSubmissionDto {
  @ApiPropertyOptional() @IsOptional() @IsString() submissionCode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() submissionDate?: string;
  @ApiProperty() @IsString() consultantId!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() requirementId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() clientId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() vendorId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() primeVendorId?: string;
  // Typed names — bench sales partners are recorded per submission
  // rather than maintained as records.
  @ApiPropertyOptional() @IsOptional() @IsString() requirementTitle?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() clientName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() vendorName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() recruiterId?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) submittedRate?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) billRate?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) payRate?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() submissionEmail?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() followUpDate?: string;
  @ApiProperty({ enum: SubmissionStatus }) @IsEnum(SubmissionStatus) status!: SubmissionStatus;
}

export class MoveSubmissionStatusDto {
  @ApiProperty({ enum: SubmissionStatus }) @IsEnum(SubmissionStatus) toStatus!: SubmissionStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() note?: string;
}

export class UpsertInterviewDto {
  @ApiPropertyOptional() @IsOptional() @IsString() interviewCode?: string;
  @ApiProperty() @IsString() consultantId!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() submissionId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() requirementId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() vendorId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() clientId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() requirementTitle?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() clientName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() vendorName?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) round?: number;
  @ApiProperty({ enum: InterviewType }) @IsEnum(InterviewType) interviewType!: InterviewType;
  @ApiPropertyOptional() @IsOptional() @IsString() timeZone?: string;
  @ApiProperty() @IsString() scheduledAt!: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(15) durationMins?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() interviewerName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() meetingLink?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() feedback?: string;
  @ApiPropertyOptional({ enum: InterviewResult }) @IsOptional() @IsEnum(InterviewResult) result?: InterviewResult;
  @ApiPropertyOptional() @IsOptional() @IsString() recruiterNotes?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() nextRoundDate?: string;
}
