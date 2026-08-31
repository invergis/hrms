import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Min } from "class-validator";
import { C2CInvoiceStatus } from "@prisma/client";

// Mirrors GenerateInvoiceDto/UpdateInvoiceDto — generates a client invoice
// from approved C2CTimesheets for a client + billing month.
export class GenerateC2CInvoiceDto {
  @ApiProperty() @IsString() clientId!: string;
  @ApiProperty({ description: "Any date within the billing month" }) @IsDateString() periodStart!: string;
}

export class UpdateC2CInvoiceLineItemDto {
  @ApiProperty() @IsString() id!: string;
  @ApiProperty() @IsNumber() @Min(0) hoursWorked!: number;
  @ApiProperty() @IsNumber() @Min(0) rate!: number;
}

export class UpdateC2CInvoiceDto {
  @ApiPropertyOptional() @IsOptional() @IsString() invoiceNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() invoiceDate?: string;
  @ApiPropertyOptional({ enum: C2CInvoiceStatus }) @IsOptional() @IsEnum(C2CInvoiceStatus) status?: C2CInvoiceStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional({ type: [UpdateC2CInvoiceLineItemDto] }) @IsOptional() lineItems?: UpdateC2CInvoiceLineItemDto[];
}
