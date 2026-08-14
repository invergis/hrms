import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

/** Role names whose holders can be assigned recruiting work. */
const RECRUITER_ROLES = ["Recruiter", "Bench Sales Recruiter", "Administrator", "HR Manager"];

@Injectable()
export class RecruitersService {
  constructor(private prisma: PrismaService) {}

  /**
   * People who can be assigned as a recruiter.
   *
   * Drawn from Users rather than Employees: a recruiter needs an account and
   * permissions, so assignment and login belong on the same record. One shared
   * list serves both Recruitment and Bench Sales.
   */
  async list(companyId: string) {
    const users = await this.prisma.client.user.findMany({
      where: {
        companyId,
        isActive: true,
        role: { name: { in: RECRUITER_ROLES } },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: { select: { name: true } },
      },
      orderBy: { name: "asc" },
    });

    return users.map((u) => ({
      id: u.id,
      // Some accounts are created without a display name; the email is a
      // better fallback than an empty dropdown entry.
      name: u.name?.trim() || u.email,
      email: u.email,
      role: u.role.name,
    }));
  }
}
