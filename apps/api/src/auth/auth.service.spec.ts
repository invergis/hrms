import { Test } from "@nestjs/testing";
import { UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { AuthService } from "./auth.service";
import { UsersService } from "../users/users.service";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { MailService } from "../common/mail/mail.service";
import { EncryptionService } from "../common/crypto/encryption.service";

// AuthService touches the DB via PrismaService for things like refresh-token
// storage and security-settings lookups — everything here is mocked so these
// run instantly with no real Postgres connection, focused purely on the
// security-critical branching logic (MFA gating, lockouts, token issuance).

describe("AuthService", () => {
  let authService: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let prismaService: any;
  let jwtService: jest.Mocked<JwtService>;

  const baseUser = {
    id: "user-1",
    email: "test@example.com",
    companyId: "company-1",
    roleId: "role-1",
    role: { name: "Administrator" },
    isActive: true,
    passwordHash: "",
    lockedUntil: null as Date | null,
    mfaEnabled: false,
    mfaSecret: null as string | null,
    failedLoginCount: 0,
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: {
          findByEmail: jest.fn(),
          findById: jest.fn(),
          recordFailedLogin: jest.fn(),
          resetFailedLogins: jest.fn(),
        }},
        { provide: PrismaService, useValue: {
          client: {
            securitySettings: { findUnique: jest.fn().mockResolvedValue({ maxLoginAttempts: 5 }) },
            user: { update: jest.fn(), findFirst: jest.fn() },
          },
        }},
        { provide: JwtService, useValue: {
          sign: jest.fn().mockReturnValue("signed.jwt.token"),
          verify: jest.fn(),
        }},
        { provide: AuditService, useValue: { log: jest.fn() } },
        // Mail is stubbed — delivery itself is covered by MailService's own tests.
        { provide: MailService, useValue: { send: jest.fn().mockResolvedValue({ sent: true }) } },
        // Encryption is stubbed as a passthrough — its own behavior is covered
        // by EncryptionService's own tests.
        { provide: EncryptionService, useValue: { decrypt: jest.fn((v) => v), encrypt: jest.fn((v) => v) } },
      ],
    }).compile();

    authService = module.get(AuthService);
    usersService = module.get(UsersService);
    prismaService = module.get(PrismaService);
    jwtService = module.get(JwtService);
  });

  describe("validateCredentials", () => {
    it("returns null for a non-existent email (no user enumeration signal)", async () => {
      usersService.findByEmail.mockResolvedValue(null);
      const result = await authService.validateCredentials("nobody@example.com", "anything");
      expect(result).toBeNull();
    });

    it("returns null for an inactive user even with the correct password", async () => {
      const hash = await bcrypt.hash("correct-password", 4);
      usersService.findByEmail.mockResolvedValue({ ...baseUser, passwordHash: hash, isActive: false } as any);
      const result = await authService.validateCredentials(baseUser.email, "correct-password");
      expect(result).toBeNull();
    });

    it("throws ForbiddenException when the account is currently locked", async () => {
      const future = new Date(Date.now() + 60_000);
      usersService.findByEmail.mockResolvedValue({ ...baseUser, lockedUntil: future } as any);
      await expect(authService.validateCredentials(baseUser.email, "anything")).rejects.toThrow();
    });

    it("returns null and records a failed attempt on wrong password", async () => {
      const hash = await bcrypt.hash("correct-password", 4);
      usersService.findByEmail.mockResolvedValue({ ...baseUser, passwordHash: hash } as any);
      const result = await authService.validateCredentials(baseUser.email, "wrong-password");
      expect(result).toBeNull();
      expect(usersService.recordFailedLogin).toHaveBeenCalledWith(baseUser.id, 5);
    });

    it("returns the user on correct password", async () => {
      const hash = await bcrypt.hash("correct-password", 4);
      usersService.findByEmail.mockResolvedValue({ ...baseUser, passwordHash: hash } as any);
      const result = await authService.validateCredentials(baseUser.email, "correct-password");
      expect(result).toEqual(expect.objectContaining({ id: baseUser.id }));
    });
  });

  describe("login", () => {
    it("issues tokens directly when MFA is not enabled", async () => {
      prismaService.client.user.update.mockResolvedValue({});
      const result = await authService.login({ ...baseUser, mfaEnabled: false } as any);
      expect(result).toEqual(expect.objectContaining({ accessToken: expect.any(String), refreshToken: expect.any(String) }));
    });

    it("returns a pending MFA token instead of real tokens when MFA is enabled", async () => {
      const result = await authService.login({ ...baseUser, mfaEnabled: true } as any);
      expect(result).toEqual({ requiresMfa: true, mfaToken: expect.any(String) });
      // Critical: must NOT contain a usable accessToken alongside the MFA prompt.
      expect(result).not.toHaveProperty("accessToken");
    });
  });

  describe("verifyMfa", () => {
    it("rejects an expired or invalid MFA session token", async () => {
      jwtService.verify.mockImplementation(() => { throw new Error("expired"); });
      await expect(authService.verifyMfa("bad-token", "123456")).rejects.toThrow(UnauthorizedException);
    });

    it("rejects a token that wasn't issued for the MFA stage", async () => {
      jwtService.verify.mockReturnValue({ sub: baseUser.id, stage: "not-mfa" });
      await expect(authService.verifyMfa("token", "123456")).rejects.toThrow(UnauthorizedException);
    });
  });
});
