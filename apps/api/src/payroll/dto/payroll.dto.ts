import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsNumber, IsOptional, IsString, Min } from "class-validator";
import { PaymentMethod, PayrollStatus } from "@prisma/client";

// Mirrors #payrollForm from the original app.
export class UpsertPayrollDto {
  @ApiPropertyOptional() @IsOptional() @IsString() payrollCode?: string; // auto-generated if blank
  @ApiProperty() @IsString() employeeId!: string;
  @ApiProperty() @IsString() department!: string;
  @ApiProperty() @IsString() periodStart!: string;
  @ApiProperty() @IsString() periodEnd!: string;
  @ApiProperty() @IsString() payrollDate!: string;
  @ApiProperty() @IsNumber() @Min(0) hours!: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) overtimeHours?: number;
  @ApiProperty() @IsNumber() @Min(0) rate!: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) bonus?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) commission?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) allowance?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) tax?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) insurance?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) retirement?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) otherDeductions?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) employerLiability?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) otherEmployerCosts?: number;
  @ApiProperty({ enum: PaymentMethod }) @IsEnum(PaymentMethod) method!: PaymentMethod;
  @ApiProperty({ enum: PayrollStatus }) @IsEnum(PayrollStatus) status!: PayrollStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() checkNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() bankRef?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}
