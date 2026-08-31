import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsEmail, IsEnum, IsOptional, IsString } from "class-validator";
import { PartnerStatus } from "@prisma/client";

// C2C's own Client directory — deliberately separate from the Bench
// Sales/Recruitment Vendor/Client tables.
export class UpsertC2CVendorDto {
  @ApiProperty() @IsString() vendorCode!: string;
  @ApiProperty() @IsString() name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() contactName?: string;
  @ApiPropertyOptional() @IsOptional() @IsEmail() email?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() address?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() city?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() state?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() country?: string;
  @ApiPropertyOptional({ enum: PartnerStatus }) @IsOptional() @IsEnum(PartnerStatus) status?: PartnerStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}
