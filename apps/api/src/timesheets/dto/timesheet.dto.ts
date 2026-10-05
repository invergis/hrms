import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  ArrayNotEmpty, IsArray, IsBoolean, IsDateString, IsIn, IsNumber, IsOptional, IsString, Max, Min, MinLength,
} from "class-validator";

// A half-month period holds at most 16 days × 24h; anything above is a typo.
const MAX_HOURS = 384;

export class UpsertTimesheetDto {
  @ApiProperty({ enum: ["W2", "C2C"] }) @IsIn(["W2", "C2C"]) personType!: "W2" | "C2C";
  @ApiProperty({ description: "Employee id for W2, C2C consultant id for C2C" }) @IsString() personId!: string;
  @ApiProperty({ description: "Any date within the half-month period" }) @IsDateString() periodDate!: string;
  @ApiProperty() @IsString() @MinLength(1) vendorName!: string;
  @ApiProperty() @IsNumber() @Min(0) @Max(MAX_HOURS) regularHours!: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) @Max(MAX_HOURS) overtimeHours?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) @Max(MAX_HOURS) ptoHours?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) @Max(MAX_HOURS) holidayHours?: number;
  @ApiProperty() @IsNumber() @Min(0) billRate!: number;
  @ApiProperty() @IsNumber() @Min(0) payRate!: number;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional({ description: "Submit for approval straight away" }) @IsOptional() @IsBoolean() submit?: boolean;
}

export class TimesheetIdsDto {
  @ApiProperty({ type: [String] }) @IsArray() @ArrayNotEmpty() @IsString({ each: true }) ids!: string[];
}

export class RejectTimesheetDto {
  @ApiProperty() @IsString() @MinLength(1) reason!: string;
}

export class ListTimesheetsQuery {
  @ApiPropertyOptional({ example: "2026-10" }) @IsOptional() @IsString() month?: string;
  @ApiPropertyOptional({ enum: ["1", "2"] }) @IsOptional() @IsIn(["1", "2"]) half?: "1" | "2";
  @ApiPropertyOptional({ enum: ["W2", "C2C"] }) @IsOptional() @IsIn(["W2", "C2C"]) personType?: "W2" | "C2C";
  @ApiPropertyOptional() @IsOptional() @IsString() search?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() vendor?: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(["DRAFT", "SUBMITTED", "APPROVED", "REJECTED"]) status?: string;
  @ApiPropertyOptional({ enum: ["billed", "unbilled"], description: "Whether it's on a vendor invoice" })
  @IsOptional() @IsIn(["billed", "unbilled"]) billing?: "billed" | "unbilled";
}
