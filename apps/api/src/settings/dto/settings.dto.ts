import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsArray, IsBoolean, IsInt, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CompanySettingsDto {
  @ApiProperty() @IsString() name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() address?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() email?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() website?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() currency?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() language?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() timezone?: string;
}

export class PayrollSettingsDto {
  @ApiProperty() @IsString() frequency!: string;
  @ApiProperty() @IsInt() @Min(1) payDay!: number;
  @ApiProperty() @IsNumber() @Min(0) overtimeRate!: number;
  @ApiProperty() @IsNumber() @Min(0) taxRate!: number;
  @ApiProperty() @IsString() currency!: string;
  @ApiProperty() @IsBoolean() autoApprove!: boolean;
}

export class ExpenseSettingsDto {
  @ApiProperty() @IsNumber() @Min(0) threshold!: number;
  @ApiProperty() @IsString() currency!: string;
  @ApiProperty() @IsBoolean() receiptRequired!: boolean;
  @ApiProperty({ type: [String] }) @IsArray() @IsString({ each: true }) categories!: string[];
}

export class RevenueSettingsDto {
  @ApiProperty() @IsString() invoicePrefix!: string;
  @ApiProperty() @IsString() paymentTerms!: string;
  @ApiProperty() @IsNumber() @Min(0) taxRate!: number;
  @ApiProperty() @IsNumber() @Min(0) lateFeeRate!: number;
}

export class EmailSettingsDto {
  @ApiProperty() @IsString() host!: string;
  @ApiProperty() @IsInt() port!: number;
  @ApiProperty() @IsString() username!: string;
  @ApiProperty({ description: "Reference to a secret in AWS Secrets Manager / SSM — never the raw password." })
  @IsString() passwordSecretRef!: string;
  @ApiProperty() @IsString() fromAddress!: string;
  @ApiProperty() @IsString() fromName!: string;
  @ApiProperty() @IsBoolean() tls!: boolean;
}

export class SmsSettingsDto {
  @ApiProperty() @IsString() provider!: string;
  @ApiProperty({ description: "Reference to a secret — never the raw API key." })
  @IsString() apiKeySecretRef!: string;
  @ApiProperty() @IsString() senderId!: string;
  @ApiProperty() @IsBoolean() enabled!: boolean;
}

export class SecuritySettingsDto {
  @ApiProperty() @IsBoolean() twoFactorRequired!: boolean;
  @ApiProperty() @IsInt() @Min(8) minPasswordLength!: number;
  @ApiProperty() @IsInt() @Min(0) passwordExpiryDays!: number;
  @ApiProperty() @IsInt() @Min(1) sessionTimeoutMinutes!: number;
  @ApiProperty() @IsInt() @Min(1) maxLoginAttempts!: number;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) ipAllowList?: string[];
}

export class NotificationToggleDto {
  @ApiProperty() @IsString() key!: string;
  @ApiProperty() @IsBoolean() enabled!: boolean;
}

export class RolePermissionDto {
  @ApiProperty() @IsString() module!: string;
  @ApiProperty() @IsBoolean() canView!: boolean;
  @ApiProperty() @IsBoolean() canEdit!: boolean;
  @ApiProperty() @IsBoolean() canDelete!: boolean;
}

export class UpdateRolePermissionsDto {
  @ApiProperty({ type: [RolePermissionDto] }) @IsArray() permissions!: RolePermissionDto[];
}

export class UpsertRoleDto {
  @ApiProperty() @IsString() name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
}
