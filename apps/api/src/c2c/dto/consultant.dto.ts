import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsDateString, IsEmail, IsEnum, IsNumber, IsOptional, IsString, Min } from "class-validator";
import { C2CStatus } from "@prisma/client";

// Mirrors UpsertEmployeeDto's shape, but for a C2C consultant — a person
// employed and paid by another company (employerName, a plain text entry —
// we don't manage those companies as records), whose hours we bill to a
// client (from C2C's own client directory, C2CVendor) instead of running
// payroll for them.
export class UpsertC2CConsultantDto {
  @ApiProperty() @IsString() consultantCode!: string;
  @ApiProperty() @IsString() name!: string;
  @ApiPropertyOptional() @IsOptional() @IsEmail() email?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
  @ApiProperty({ description: "Employer / W2 company that employs and pays this consultant (free text)." }) @IsString() employerName!: string;
  @ApiProperty({ description: "Client we invoice for this consultant's hours." }) @IsString() clientId!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() project?: string;
  @ApiProperty() @IsDateString() startDate!: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() endDate?: string;
  @ApiProperty({ description: "Rate billed to the client." }) @IsNumber() @Min(0) billingRate!: number;
  @ApiProperty({ description: "Rate paid to the employer / W2 company." }) @IsNumber() @Min(0) payRate!: number;
  @ApiPropertyOptional() @IsOptional() @IsString() paymentTerms?: string;
  @ApiProperty({ enum: C2CStatus }) @IsEnum(C2CStatus) status!: C2CStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}
