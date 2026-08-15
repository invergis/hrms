import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Min } from "class-validator";
import { InvoiceStatus, WorkHourSource } from "@prisma/client";

export class UpsertVendorAssignmentDto {
  @ApiProperty() @IsString() employeeId!: string;
  @ApiProperty() @IsString() vendorId!: string;
  @ApiProperty() @IsDateString() startDate!: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() endDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}

export class UpsertWorkHourEntryDto {
  @ApiProperty() @IsString() employeeId!: string;
  @ApiProperty() @IsString() vendorId!: string;
  @ApiProperty() @IsDateString() workDate!: string;
  @ApiProperty() @IsNumber() @Min(0) hours!: number;
  @ApiPropertyOptional({ enum: WorkHourSource }) @IsOptional() @IsEnum(WorkHourSource) source?: WorkHourSource;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}

export class GenerateInvoiceDto {
  @ApiProperty() @IsString() vendorId!: string;
  @ApiProperty() @IsDateString() billingPeriodStart!: string;
  @ApiProperty() @IsDateString() billingPeriodEnd!: string;
  @ApiProperty() @IsString() billingPeriodLabel!: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() invoiceDate?: string;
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
