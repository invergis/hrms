import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  findByEmail(email: string) {
    return this.prisma.client.user.findUnique({
      where: { email },
      include: { role: { include: { permissions: true } } },
    });
  }

  async findById(id: string) {
    const user = await this.prisma.client.user.findUnique({
      where: { id },
      include: { role: { include: { permissions: true } } },
    });
    if (!user) throw new NotFoundException("User not found.");
    return user;
  }

  async recordFailedLogin(userId: string, maxAttempts: number) {
    const user = await this.prisma.client.user.update({
      where: { id: userId },
      data: { failedLoginCount: { increment: 1 } },
    });
    if (user.failedLoginCount >= maxAttempts) {
      // Lock for 15 minutes, mirroring securitySettings.maxLoginAttempts from the old app
      await this.prisma.client.user.update({
        where: { id: userId },
        data: { lockedUntil: new Date(Date.now() + 15 * 60_000) },
      });
    }
  }

  resetFailedLogins(userId: string) {
    return this.prisma.client.user.update({
      where: { id: userId },
      data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() },
    });
  }
}
