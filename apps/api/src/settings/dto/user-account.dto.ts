import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsBoolean, IsEmail, IsOptional, IsString, MinLength } from "class-validator";

export class CreateUserAccountDto {
  @ApiProperty() @IsString() name!: string;
  @ApiProperty() @IsEmail() email!: string;
  // Static floor — the service additionally enforces the company's live
  // securitySettings.minPasswordLength, which can be set higher than this.
  @ApiProperty() @IsString() @MinLength(8) password!: string;
  @ApiProperty() @IsString() roleId!: string;
  @ApiPropertyOptional({ description: "Link to an existing Employee record." })
  @IsOptional() @IsString() employeeId?: string;
}

export class ChangeUserRoleDto {
  @ApiProperty() @IsString() roleId!: string;
}

export class SetUserActiveDto {
  @ApiProperty() @IsBoolean() isActive!: boolean;
}

export class ResetUserPasswordDto {
  @ApiProperty() @IsString() @MinLength(8) password!: string;
}

export class LinkUserEmployeeDto {
  @ApiPropertyOptional({ description: "Employee id to link, or omit/null to unlink." })
  @IsOptional() @IsString() employeeId?: string | null;
}
