import { Injectable, UnauthorizedException, BadRequestException, ForbiddenException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import * as crypto from "crypto";
import { authenticator } from "otplib";
import { UsersService } from "../users/users.service";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { JwtPayload } from "./strategies/jwt.strategy";
import { MailService } from "../common/mail/mail.service";
import { passwordResetEmail } from "../common/mail/templates";
import { EncryptionService } from "../common/crypto/encryption.service";

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private prisma: PrismaService,
    private jwtService: JwtService,
    private auditService: AuditService,
    private mailService: MailService,
    private encryption: EncryptionService,
  ) {}

  async validateCredentials(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user || !user.isActive) return null;

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new ForbiddenException("Account is temporarily locked due to repeated failed logins.");
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      const security = await this.prisma.client.securitySettings.findUnique({ where: { companyId: user.companyId } });
      await this.usersService.recordFailedLogin(user.id, security?.maxLoginAttempts ?? 5);
      return null;
    }

    return user;
  }

  /** Step 1 of login: password already verified by LocalStrategy. Issues either
   *  full tokens, or — if MFA is enabled for the user — a short-lived mfaToken. */
  async login(user: { id: string; email: string; companyId: string; roleId: string; role: { name: string }; mfaEnabled: boolean }) {
    if (user.mfaEnabled) {
      const mfaToken = this.jwtService.sign({ sub: user.id, stage: "mfa" }, { expiresIn: "5m" });
      return { requiresMfa: true, mfaToken };
    }
    return this.issueTokens(user);
  }

  async verifyMfa(mfaToken: string, code: string) {
    let payload: { sub: string; stage: string };
    try {
      payload = this.jwtService.verify(mfaToken);
    } catch {
      throw new UnauthorizedException("MFA session expired. Please log in again.");
    }
    if (payload.stage !== "mfa") throw new UnauthorizedException("Invalid MFA session.");

    const user = await this.usersService.findById(payload.sub);
    // decrypt() passes through a legacy plaintext secret unchanged, so this
    // is safe regardless of whether ENCRYPTION_KEY was set when it was written.
    const isValid = authenticator.check(code, this.encryption.decrypt(user.mfaSecret) ?? "");
    if (!isValid) throw new UnauthorizedException("Invalid authentication code.");

    return this.issueTokens(user);
  }

  private async issueTokens(user: { id: string; email: string; companyId: string; roleId: string; role: { name: string } }) {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      roleId: user.roleId,
      roleName: user.role.name,
      companyId: user.companyId,
    };
    const accessToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_ACCESS_SECRET,
      expiresIn: process.env.JWT_ACCESS_TTL ?? "15m",
    });
    const refreshToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_REFRESH_SECRET,
      expiresIn: process.env.JWT_REFRESH_TTL ?? "30d",
    });

    // Store only a hash of the refresh token (rotation-friendly, revocable on logout).
    const refreshTokenHash = await bcrypt.hash(refreshToken, 12);
    await this.prisma.client.user.update({
      where: { id: user.id },
      data: {
        refreshTokenHash,
        refreshTokenExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60_000),
      },
    });
    await this.usersService.resetFailedLogins(user.id);
    await this.auditService.log({
      companyId: user.companyId,
      userId: user.id,
      action: "Logged in",
      module: "Auth",
      details: `${user.email} signed in`,
    });

    return { accessToken, refreshToken };
  }

  async refresh(userId: string, refreshToken: string) {
    const user = await this.usersService.findById(userId);
    if (!user.refreshTokenHash) throw new UnauthorizedException("Session expired.");
    const isValid = await bcrypt.compare(refreshToken, user.refreshTokenHash);
    if (!isValid) throw new UnauthorizedException("Invalid refresh token.");
    return this.issueTokens(user);
  }

  async logout(userId: string) {
    await this.prisma.client.user.update({
      where: { id: userId },
      data: { refreshTokenHash: null, refreshTokenExpiresAt: null },
    });
  }

  /** Always responds the same way whether or not the email exists, to avoid
   *  account enumeration — the reset email itself is dispatched via BullMQ
   *  in the Notifications module (wired up when the Settings module lands). */
  async forgotPassword(email: string) {
    const user = await this.usersService.findByEmail(email);
    // Silent no-op for unknown addresses — the controller returns the same
    // response either way so this can't be used to enumerate accounts.
    if (!user) return;

    const resetToken = crypto.randomBytes(32).toString("hex");
    await this.prisma.client.user.update({
      where: { id: user.id },
      data: { resetToken, resetTokenExpiresAt: new Date(Date.now() + 60 * 60_000) },
    });

    const baseUrl = process.env.NEXT_PUBLIC_WEB_URL ?? "http://localhost:3000";
    const resetUrl = `${baseUrl}/reset-password?token=${resetToken}`;
    const { subject, html, text } = passwordResetEmail(resetUrl, 60);

    const result = await this.mailService.send(user.companyId, { to: user.email, subject, html, text });

    await this.auditService.log({
      companyId: user.companyId,
      userId: user.id,
      action: result.sent ? "Password reset requested" : "Password reset requested (email not sent)",
      module: "Auth",
      details: result.sent ? `Reset link emailed to ${user.email}` : `Email delivery failed: ${result.reason}`,
    });

    return resetToken;
  }

  async resetPassword(token: string, newPassword: string) {
    const user = await this.prisma.client.user.findFirst({ where: { resetToken: token } });
    if (!user || !user.resetTokenExpiresAt || user.resetTokenExpiresAt < new Date()) {
      throw new BadRequestException("Reset link is invalid or has expired.");
    }
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await this.prisma.client.user.update({
      where: { id: user.id },
      data: { passwordHash, resetToken: null, resetTokenExpiresAt: null, failedLoginCount: 0, lockedUntil: null },
    });
    await this.auditService.log({
      companyId: user.companyId,
      userId: user.id,
      action: "Reset password",
      module: "Auth",
      details: `${user.email} reset their password`,
    });
  }
}
