import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { ApiTags, ApiOperation } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { Request } from "express";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";
import { MfaVerifyDto } from "./dto/mfa-verify.dto";
import { ForgotPasswordDto } from "./dto/forgot-password.dto";
import { ResetPasswordDto } from "./dto/reset-password.dto";
import { RefreshDto } from "./dto/refresh.dto";
import { LocalAuthGuard } from "./guards/local-auth.guard";
import { JwtRefreshGuard } from "./guards/jwt-refresh.guard";
import { JwtAuthGuard } from "./guards/jwt-auth.guard";
import { Public } from "./decorators/public.decorator";
import { CurrentUser } from "./decorators/current-user.decorator";

type AuthedUser = {
  id: string; email: string; name: string; role: string;
  permissions: { module: string; canView: boolean; canEdit: boolean; canDelete: boolean }[];
};

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(private authService: AuthService) {}

  @Public()
  @UseGuards(LocalAuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post("login")
  @ApiOperation({ summary: "Log in with email + password. Returns tokens, or an mfaToken if MFA is enabled." })
  async login(@Req() req: Request, @Body() _dto: LoginDto) {
    return this.authService.login(req.user as any);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post("mfa/verify")
  @ApiOperation({ summary: "Complete login by verifying a TOTP code from an authenticator app." })
  async verifyMfa(@Body() dto: MfaVerifyDto) {
    return this.authService.verifyMfa(dto.mfaToken, dto.code);
  }

  @Public()
  @UseGuards(JwtRefreshGuard)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post("refresh")
  @ApiOperation({ summary: "Exchange a valid refresh token for a new access + refresh token pair." })
  async refresh(@Req() req: Request, @Body() _dto: RefreshDto) {
    const user = req.user as { sub: string; refreshToken: string };
    return this.authService.refresh(user.sub, user.refreshToken);
  }

  @UseGuards(JwtAuthGuard)
  @Get("me")
  me(@CurrentUser() user: AuthedUser) {
    // Permissions are resolved per-request by the JWT strategy, so this always
    // reflects the current role — no re-login needed after a role change.
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      permissions: user.permissions,
    };
  }

  @Post("logout")
  async logout(@CurrentUser() user: { id: string }) {
    await this.authService.logout(user.id);
    return { success: true };
  }

  @Public()
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Post("forgot-password")
  @ApiOperation({ summary: "Request a password reset email." })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    await this.authService.forgotPassword(dto.email);
    // Always returns the same generic response — never reveals whether the email exists.
    return { message: "If an account exists for that email, a reset link has been sent." };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post("reset-password")
  @ApiOperation({ summary: "Set a new password using a reset token." })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.authService.resetPassword(dto.token, dto.password);
    return { message: "Password updated. You can now log in." };
  }
}
