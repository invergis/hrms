import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { PaymentMethod } from "@prisma/client";
import {
  ArrayNotEmpty, IsArray, IsDateString, IsEnum, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min, MinLength,
} from "class-validator";

export class CreateVendorInvoicesDto {
  @ApiProperty({ type: [String], description: "Approved, unbilled timesheets. Grouped into one invoice per vendor per period." })
  @IsArray() @ArrayNotEmpty() @IsString({ each: true }) timesheetIds!: string[];
  @ApiPropertyOptional({ description: "Defaults to today" }) @IsOptional() @IsDateString() issueDate?: string;
  @ApiPropertyOptional({ description: "Days until due. Defaults to the vendor's terms, else 30." })
  @IsOptional() @IsInt() @Min(0) @Max(365) termsDays?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}

/** Issue date, tax and discount can only change while the invoice is a
 *  draft; due date and notes can change at any time. */
export class UpdateVendorInvoiceDto {
  @ApiPropertyOptional() @IsOptional() @IsDateString() issueDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() dueDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) taxAmount?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) discount?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string | null;
  @ApiPropertyOptional({ description: "Date the vendor promised to pay; null clears it" })
  @IsOptional() @IsDateString() promiseDate?: string | null;
}

export class InvoiceIdsDto {
  @ApiProperty({ type: [String] }) @IsArray() @ArrayNotEmpty() @IsString({ each: true }) ids!: string[];
}

/** Records a payment for the full balance of each selected invoice. */
export class MarkPaidDto extends InvoiceIdsDto {
  @ApiProperty() @IsDateString() paymentDate!: string;
  @ApiPropertyOptional({ enum: PaymentMethod }) @IsOptional() @IsEnum(PaymentMethod) method?: PaymentMethod;
  @ApiPropertyOptional() @IsOptional() @IsString() reference?: string;
}

export class RecordPaymentDto {
  @ApiProperty() @IsNumber() @Min(0.01) amount!: number;
  @ApiProperty() @IsDateString() paymentDate!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() reference?: string;
  @ApiPropertyOptional({ enum: PaymentMethod }) @IsOptional() @IsEnum(PaymentMethod) method?: PaymentMethod;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}

export class ListVendorInvoicesQuery {
  @ApiPropertyOptional() @IsOptional() @IsIn(["DRAFT", "SENT", "PARTIALLY_PAID", "PAID", "OVERDUE"]) status?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() vendor?: string;
  @ApiPropertyOptional({ description: "Invoice number, vendor or person billed" }) @IsOptional() @IsString() search?: string;
  @ApiPropertyOptional({ example: "2026-10", description: "Issue month" }) @IsOptional() @IsString() month?: string;
  @ApiPropertyOptional({ example: "2026-10", description: "Month worked (the invoice period)" }) @IsOptional() @IsString() period?: string;
}

export class MonthlyQuery {
  @ApiPropertyOptional({ example: "2026", description: "Calendar year; defaults to this year" }) @IsOptional() @IsString() year?: string;
}

export class VendorQuery {
  @ApiProperty() @IsString() @MinLength(1) name!: string;
}
