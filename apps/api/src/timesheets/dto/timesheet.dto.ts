import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  ArrayNotEmpty, IsArray, IsBoolean, IsDateString, IsIn, IsNumber, IsOptional, IsString, Max, Min, MinLength,
} from "class-validator";

// A month holds at most 31 days × 24h; anything above is a typo.
const MAX_HOURS = 744;

export class UpsertTimesheetDto {
  @ApiProperty({ enum: ["W2", "C2C"] }) @IsIn(["W2", "C2C"]) personType!: "W2" | "C2C";
  @ApiProperty({ description: "Employee id for W2, C2C consultant id for C2C" }) @IsString() personId!: string;
  @ApiProperty({ description: "Any date within the month" }) @IsDateString() periodDate!: string;
  @ApiProperty() @IsString() @MinLength(1) vendorName!: string;
  @ApiProperty() @IsNumber() @Min(0) @Max(MAX_HOURS) regularHours!: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) @Max(MAX_HOURS) overtimeHours?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) @Max(MAX_HOURS) ptoHours?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) @Max(MAX_HOURS) holidayHours?: number;
  @ApiProperty() @IsNumber() @Min(0) billRate!: number;
  @ApiProperty() @IsNumber() @Min(0) payRate!: number;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional({ description: "Submit for approval straight away" }) @IsOptional() @IsBoolean() submit?: boolean;
  @ApiPropertyOptional({ description: "Administrator only: save despite the joining date rule" }) @IsOptional() @IsBoolean() overrideJoiningDate?: boolean;
  @ApiPropertyOptional({ description: "Required with overrideJoiningDate; goes in the audit log" }) @IsOptional() @IsString() overrideReason?: string;
}

export class TimesheetIdsDto {
  @ApiProperty({ type: [String] }) @IsArray() @ArrayNotEmpty() @IsString({ each: true }) ids!: string[];
}

export class RejectTimesheetDto {
  @ApiProperty() @IsString() @MinLength(1) reason!: string;
}

export class ListTimesheetsQuery {
  @ApiPropertyOptional({ example: "2026-10" }) @IsOptional() @IsString() month?: string;
  @ApiPropertyOptional({ enum: ["W2", "C2C"] }) @IsOptional() @IsIn(["W2", "C2C"]) personType?: "W2" | "C2C";
  @ApiPropertyOptional() @IsOptional() @IsString() search?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() vendor?: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(["DRAFT", "SUBMITTED", "APPROVED", "REJECTED"]) status?: string;
  @ApiPropertyOptional({ enum: ["billed", "unbilled"], description: "Whether it's on a vendor invoice" })
  @IsOptional() @IsIn(["billed", "unbilled"]) billing?: "billed" | "unbilled";
}
