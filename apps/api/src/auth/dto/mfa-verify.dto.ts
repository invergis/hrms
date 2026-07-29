import { ApiProperty } from "@nestjs/swagger";
import { IsString, Length } from "class-validator";

export class MfaVerifyDto {
  @ApiProperty({ description: "Pending-MFA session token issued after password check." })
  @IsString()
  mfaToken!: string;

  @ApiProperty({ example: "123456" })
  @IsString()
  @Length(6, 6)
  code!: string;
}
