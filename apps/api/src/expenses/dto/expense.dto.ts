import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsNumber, IsOptional, IsString, Min } from "class-validator";
import { PaymentMethod, ExpenseApprovalStatus } from "@prisma/client";

// Mirrors #expenseForm from the original app.
export class UpsertExpenseDto {
  @ApiPropertyOptional() @IsOptional() @IsString() expenseCode?: string;
  @ApiPropertyOptional({ description: "Omit for a company expense not tied to an employee." }) @IsOptional() @IsString() employeeId?: string;
  @ApiProperty() @IsString() department!: string;
  @ApiProperty() @IsString() category!: string;
  @ApiProperty() @IsString() vendor!: string;
  @ApiProperty() @IsNumber() @Min(0) amount!: number;
  @ApiPropertyOptional() @IsOptional() @IsString() currency?: string;
  @ApiProperty({ enum: ExpenseApprovalStatus }) @IsEnum(ExpenseApprovalStatus) approvalStatus!: ExpenseApprovalStatus;
  @ApiPropertyOptional({ enum: PaymentMethod }) @IsOptional() @IsEnum(PaymentMethod) paymentMethod?: PaymentMethod;
  @ApiProperty() @IsString() expenseDate!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() project?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() client?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() receiptS3Key?: string;
}
