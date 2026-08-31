import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsBoolean, IsEnum, IsOptional, IsString } from "class-validator";
import { ReportStatus } from "@prisma/client";

// Mirrors #reportForm from the original app.
export class UpsertReportDto {
  @ApiPropertyOptional() @IsOptional() @IsString() name?: string; // auto-generated if blank
  @ApiProperty() @IsString() type!: string;
  @ApiPropertyOptional({ enum: ReportStatus }) @IsOptional() @IsEnum(ReportStatus) status?: ReportStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() dateFrom?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() dateTo?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() department?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() employeeId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() client?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() project?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() payPeriod?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() expenseCategory?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() revenueStatus?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() c2cPaymentStatus?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() groupBy?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() sortBy?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() includeCharts?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() includeSummary?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() includeDetailed?: boolean;
}
