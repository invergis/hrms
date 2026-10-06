import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsBoolean, IsEmail, IsEnum, IsNumber, IsOptional, IsString, Min } from "class-validator";
import { EmploymentType, EmployeeStatus, WorkModePreference } from "@prisma/client";

// Mirrors #employeeForm / #profileEditForm from the original app.
export class UpsertEmployeeDto {
  @ApiProperty() @IsString() employeeCode!: string;
  @ApiProperty() @IsString() name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() gender?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() dob?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() ssn?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() title?: string;
  @ApiProperty() @IsString() department!: string;
  @ApiProperty({ enum: EmploymentType }) @IsEnum(EmploymentType) employment!: EmploymentType;
  @ApiPropertyOptional() @IsOptional() @IsEmail() email?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() address?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() workLocation?: string;
  @ApiPropertyOptional({ enum: WorkModePreference }) @IsOptional() @IsEnum(WorkModePreference) workMode?: WorkModePreference;
  @ApiProperty() @IsString() startDate!: string;
  @ApiProperty({ enum: EmployeeStatus }) @IsEnum(EmployeeStatus) status!: EmployeeStatus;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) annualSalary?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() visa?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() emergencyContact?: string;
  @ApiPropertyOptional({ description: "Hourly pay rate (what we pay the employee)." }) @IsOptional() @IsNumber() @Min(0) hourlyRate?: number;
  @ApiPropertyOptional({ description: "Vendor pay rate (what the vendor pays us per hour)." }) @IsOptional() @IsNumber() @Min(0) vendorRate?: number;
}

export class DeleteEmployeeDto {
  @ApiProperty({ enum: ["soft", "permanent"] }) @IsEnum(["soft", "permanent"]) type!: "soft" | "permanent";
  @ApiProperty() @IsString() reason!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() reasonOther?: string;
  @ApiPropertyOptional({ enum: ["cascade", "keep"] }) @IsOptional() @IsEnum(["cascade", "keep"]) relatedMode?: "cascade" | "keep";
}

export class BulkDeleteEmployeesDto extends DeleteEmployeeDto {
  @ApiProperty({ type: [String] }) @IsString({ each: true }) ids!: string[];
}
