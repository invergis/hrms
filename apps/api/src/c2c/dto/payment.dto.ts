import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsDateString, IsEnum, IsNumber, IsOptional, IsString, Min } from "class-validator";
import { C2CPaymentStatus } from "@prisma/client";

// Mirrors GenerateC2CInvoiceDto, but generates a payment to the employer/W2
// vendor from INVOICED C2CTimesheets (already billed to the client) that
// don't yet have a payment line item, for a vendor + billing month.
export class GenerateC2CPaymentDto {
  @ApiProperty() @IsString() vendorId!: string;
  @ApiProperty({ description: "Any date within the billing month" }) @IsDateString() periodStart!: string;
}

export class UpdateC2CPaymentLineItemDto {
  @ApiProperty() @IsString() id!: string;
  @ApiProperty() @IsNumber() @Min(0) hoursWorked!: number;
  @ApiProperty() @IsNumber() @Min(0) rate!: number;
}

export class UpdateC2CPaymentDto {
  @ApiPropertyOptional() @IsOptional() @IsString() paymentNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() paymentDate?: string;
  @ApiPropertyOptional({ enum: C2CPaymentStatus }) @IsOptional() @IsEnum(C2CPaymentStatus) status?: C2CPaymentStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional({ type: [UpdateC2CPaymentLineItemDto] }) @IsOptional() lineItems?: UpdateC2CPaymentLineItemDto[];
}
