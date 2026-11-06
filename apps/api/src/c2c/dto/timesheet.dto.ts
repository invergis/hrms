import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsBoolean, IsDateString, IsNumber, IsOptional, IsString, Max, Min } from "class-validator";

// Mirrors apps/api/src/employees/dto/timesheet.dto.ts's timesheet DTOs,
// with employeeId/vendorId swapped for consultantId/clientId.
export class CreateC2CTimesheetDto {
  @ApiProperty() @IsString() consultantId!: string;
  @ApiProperty() @IsString() clientId!: string;
  @ApiProperty({ description: "Any date within the billing month" }) @IsDateString() periodStart!: string;
  @ApiProperty() @IsNumber() @Min(0) totalHours!: number;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional({ description: "Administrator only: save despite the joining date rule" }) @IsOptional() @IsBoolean() overrideJoiningDate?: boolean;
  @ApiPropertyOptional({ description: "Required with overrideJoiningDate; goes in the audit log" }) @IsOptional() @IsString() overrideReason?: string;
}

export class UpdateC2CTimesheetDto {
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) totalHours?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional({ description: "Administrator only: save despite the joining date rule" }) @IsOptional() @IsBoolean() overrideJoiningDate?: boolean;
  @ApiPropertyOptional({ description: "Required with overrideJoiningDate; goes in the audit log" }) @IsOptional() @IsString() overrideReason?: string;
}

export class RejectC2CTimesheetDto {
  @ApiPropertyOptional() @IsOptional() @IsString() reason?: string;
}

export class CreateC2CTimesheetEntryDto {
  @ApiProperty() @IsDateString() workDate!: string;
  @ApiProperty() @IsNumber() @Min(0.01) @Max(24) hours!: number;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional({ description: "Administrator only: save despite the joining date rule" }) @IsOptional() @IsBoolean() overrideJoiningDate?: boolean;
  @ApiPropertyOptional({ description: "Required with overrideJoiningDate; goes in the audit log" }) @IsOptional() @IsString() overrideReason?: string;
}

export class UpdateC2CTimesheetEntryDto {
  @ApiPropertyOptional() @IsOptional() @IsDateString() workDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0.01) @Max(24) hours?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional({ description: "Administrator only: save despite the joining date rule" }) @IsOptional() @IsBoolean() overrideJoiningDate?: boolean;
  @ApiPropertyOptional({ description: "Required with overrideJoiningDate; goes in the audit log" }) @IsOptional() @IsString() overrideReason?: string;
}
