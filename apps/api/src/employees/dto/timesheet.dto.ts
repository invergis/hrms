import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Min } from "class-validator";
import { InvoiceStatus, TimesheetSource } from "@prisma/client";

export class UpsertTimesheetEntryDto {
  @ApiProperty() @IsString() employeeId!: string;
  @ApiProperty() @IsString() vendorId!: string;
  @ApiProperty() @IsDateString() workDate!: string;
  @ApiProperty() @IsNumber() @Min(0) hours!: number;
  @ApiPropertyOptional({ enum: TimesheetSource }) @IsOptional() @IsEnum(TimesheetSource) source?: TimesheetSource;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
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
