import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsNumber, IsOptional, IsString, Min } from "class-validator";
import { PaymentMethod, RevenuePaymentStatus } from "@prisma/client";

// Mirrors #revenueForm from the original app.
export class UpsertRevenueDto {
  @ApiPropertyOptional() @IsOptional() @IsString() revenueCode?: string;
  @ApiProperty() @IsString() employeeId!: string;
  @ApiProperty() @IsString() department!: string;
  @ApiProperty() @IsString() client!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() project?: string;
  @ApiProperty() @IsString() invoiceNumber!: string;
  @ApiProperty() @IsString() invoiceDate!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() dueDate?: string;
  @ApiProperty() @IsNumber() @Min(0) hoursWorked!: number;
  @ApiProperty() @IsNumber() @Min(0) billingRate!: number;
  @ApiPropertyOptional() @IsOptional() @IsString() currency?: string;
  @ApiProperty({ enum: RevenuePaymentStatus }) @IsEnum(RevenuePaymentStatus) paymentStatus!: RevenuePaymentStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() receivedDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) amountReceived?: number;
  @ApiPropertyOptional({ enum: PaymentMethod }) @IsOptional() @IsEnum(PaymentMethod) paymentMethod?: PaymentMethod;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) taxAmount?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) discount?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}
