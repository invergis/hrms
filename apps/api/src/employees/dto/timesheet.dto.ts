import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Max, Min } from "class-validator";
import { InvoiceStatus } from "@prisma/client";

export class CreateTimesheetDto {
  @ApiProperty() @IsString() employeeId!: string;
  @ApiProperty() @IsString() vendorId!: string;
  @ApiProperty({ description: "Any date within the billing month" }) @IsDateString() periodStart!: string;
  @ApiProperty() @IsNumber() @Min(0) totalHours!: number;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}

export class UpdateTimesheetDto {
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) totalHours?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}

export class RejectTimesheetDto {
  @ApiPropertyOptional() @IsOptional() @IsString() reason?: string;
}

export class CreateTimesheetEntryDto {
  @ApiProperty() @IsDateString() workDate!: string;
  @ApiProperty() @IsNumber() @Min(0.01) @Max(24) hours!: number;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}

export class UpdateTimesheetEntryDto {
  @ApiPropertyOptional() @IsOptional() @IsDateString() workDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0.01) @Max(24) hours?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}

export class GenerateInvoiceDto {
  @ApiProperty() @IsString() vendorId!: string;
  @ApiProperty({ description: "Any date within the billing month" }) @IsDateString() periodStart!: string;
}

export class UpdateInvoiceLineItemDto {
  @ApiProperty() @IsString() id!: string;
  @ApiProperty() @IsNumber() @Min(0) hoursWorked!: number;
  @ApiProperty() @IsNumber() @Min(0) rate!: number;
}

export class UpdateInvoiceDto {
  @ApiPropertyOptional() @IsOptional() @IsString() invoiceNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() invoiceDate?: string;
  @ApiPropertyOptional({ enum: InvoiceStatus }) @IsOptional() @IsEnum(InvoiceStatus) status?: InvoiceStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional({ type: [UpdateInvoiceLineItemDto] }) @IsOptional() lineItems?: UpdateInvoiceLineItemDto[];
}
