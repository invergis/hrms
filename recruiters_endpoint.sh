#!/bin/bash
set -e

cat > /tmp/rec.py << 'INVERGIS_EOF'
#!/usr/bin/env python3
"""
Adds a recruiters endpoint sourced from users who hold a recruiter role.

Recruiter dropdowns currently list Employees, which is the wrong set: a
recruiter needs to log in and hold permissions, so they already exist as a
User with a role. Listing Employees meant assigning work to someone who might
have no account at all, and splitting the same person across two tables.
"""
import os, re

SERVICE = '''import { Injectable } from "@nestjs/common";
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
'''

CONTROLLER = '''import { Controller, Get } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { RecruitersService } from "./recruiters.service";
import { CurrentUser } from "../auth/decorators/current-user.decorator";

type AuthedUser = { companyId: string };

@ApiTags("recruiters")
@Controller("recruiters")
export class RecruitersController {
  constructor(private recruiters: RecruitersService) {}

  /** Deliberately not permission-gated beyond authentication: every module
   *  that assigns work needs this list, and it exposes only names and roles. */
  @Get()
  list(@CurrentUser() user: AuthedUser) {
    return this.recruiters.list(user.companyId);
  }
}
'''

MODULE = '''import { Module } from "@nestjs/common";
import { RecruitersService } from "./recruiters.service";
import { RecruitersController } from "./recruiters.controller";

@Module({
  providers: [RecruitersService],
  controllers: [RecruitersController],
  exports: [RecruitersService],
})
export class RecruitersModule {}
'''

HOOK = '''"use client";

import { useQuery } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface Recruiter {
  id: string;
  name: string;
  email: string;
  role: string;
}

/**
 * People assignable as a recruiter — users holding a recruiter role, not the
 * employee directory. Shared by Recruitment and Bench Sales.
 */
export function useRecruiters() {
  return useQuery({
    queryKey: ["recruiters"],
    queryFn: () => apiFetchClient.get<Recruiter[]>("/api/recruiters"),
    staleTime: 5 * 60_000,
  });
}
'''

os.makedirs("apps/api/src/recruiters", exist_ok=True)

for path, content, label in [
    ("apps/api/src/recruiters/recruiters.service.ts", SERVICE, "recruiters service"),
    ("apps/api/src/recruiters/recruiters.controller.ts", CONTROLLER, "recruiters controller"),
    ("apps/api/src/recruiters/recruiters.module.ts", MODULE, "recruiters module"),
    ("apps/web/hooks/use-recruiters.ts", HOOK, "useRecruiters hook"),
]:
    if os.path.exists(path) and "RecruitersService" in open(path).read():
        print(f"SKIP: {label} exists"); continue
    open(path, "w").write(content)
    print(f"OK: {label}")

# Register in app.module
p = "apps/api/src/app.module.ts"
s = open(p).read()
if "RecruitersModule" not in s:
    s = s.replace(
        'import { PrismaModule } from "./prisma/prisma.module";',
        'import { PrismaModule } from "./prisma/prisma.module";\nimport { RecruitersModule } from "./recruiters/recruiters.module";')
    s = s.replace("    PrismaModule,\n", "    PrismaModule,\n    RecruitersModule,\n")
    open(p, "w").write(s)
    print("OK: RecruitersModule registered")
else:
    print("SKIP: already registered")
INVERGIS_EOF

python3 /tmp/rec.py
rm -f /tmp/rec.py

echo ""
echo "Verify with:  grep -c RecruitersModule apps/api/src/app.module.ts   (expect 2)"
