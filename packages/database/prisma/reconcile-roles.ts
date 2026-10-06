/**
 * Reconciles the roles in an existing database with the current six-role
 * structure:
 *
 *   Administrator · HR Manager · Finance Manager
 *   Recruiter · Bench Sales Recruiter · Employee
 *
 * - Creates any of the six that are missing
 * - Updates permissions on all six to match
 * - Removes roles outside that set, but ONLY when no users are assigned to
 *   them; anything still in use is reported and left alone
 *
 * Safe to run repeatedly.
 *
 * Run with:
 *   pnpm --filter @invergis/database exec tsx prisma/reconcile-roles.ts
 */
import { createPrismaClient } from "../src";
import { AppModule } from "@prisma/client";

const prisma = createPrismaClient();

type Perms = Partial<Record<AppModule, boolean>>;

const ROLES: { name: string; description: string; viewOnly?: boolean; perms: Perms }[] = [
  {
    name: "Administrator",
    description: "Full access to all modules and settings",
    perms: {
      DASHBOARD: true, EMPLOYEES: true, RECRUITMENT: true, BENCH_SALES: true,
      PAYROLL: true, EXPENSES: true, REVENUE: true, REPORTS: true, SETTINGS: true, TIMESHEETS: true, INVOICES: true,
    },
  },
  {
    name: "HR Manager",
    description: "Employees, recruitment, and payroll",
    perms: {
      DASHBOARD: true, EMPLOYEES: true, RECRUITMENT: true, BENCH_SALES: false,
      PAYROLL: true, EXPENSES: false, REVENUE: false, REPORTS: true, SETTINGS: false, TIMESHEETS: true, INVOICES: false,
    },
  },
  {
    name: "Finance Manager",
    description: "Payroll, expenses, revenue, and reporting",
    perms: {
      DASHBOARD: true, EMPLOYEES: false, RECRUITMENT: false, BENCH_SALES: false,
      PAYROLL: true, EXPENSES: true, REVENUE: true, REPORTS: true, SETTINGS: false, TIMESHEETS: true, INVOICES: true,
    },
  },
  {
    name: "Recruiter",
    description: "Requirements, candidates, and hiring pipeline",
    perms: {
      DASHBOARD: true, EMPLOYEES: false, RECRUITMENT: true, BENCH_SALES: false,
      PAYROLL: false, EXPENSES: false, REVENUE: false, REPORTS: true, SETTINGS: false, TIMESHEETS: false, INVOICES: false,
    },
  },
  {
    name: "Bench Sales Recruiter",
    description: "Consultants, submissions, and interviews",
    perms: {
      DASHBOARD: true, EMPLOYEES: false, RECRUITMENT: false, BENCH_SALES: true,
      PAYROLL: false, EXPENSES: false, REVENUE: false, REPORTS: true, SETTINGS: false, TIMESHEETS: false, INVOICES: false,
    },
  },
  {
    name: "Employee",
    description: "View-only access to personal profile",
    viewOnly: true,
    perms: {
      DASHBOARD: true, EMPLOYEES: false, RECRUITMENT: false, BENCH_SALES: false,
      PAYROLL: false, EXPENSES: false, REVENUE: false, REPORTS: false, SETTINGS: false, TIMESHEETS: false, INVOICES: false,
    },
  },
];

async function main() {
  // Only touch companies people can actually log into. Iterating every company
  // created a duplicate set of roles in each empty tenant left behind by
  // repeated seeding.
  const companies = await prisma.company.findMany({
    where: { users: { some: {} } },
    select: { id: true, name: true },
  });

  if (companies.length === 0) {
    console.log("No company with users found — nothing to do.");
    return;
  }

  for (const company of companies) {
    console.log(`\nCompany: ${company.name}`);

    for (const spec of ROLES) {
      let role = await prisma.role.findFirst({
        where: { companyId: company.id, name: spec.name },
      });

      if (!role) {
        role = await prisma.role.create({
          data: { companyId: company.id, name: spec.name, description: spec.description },
        });
        console.log(`  created  ${spec.name}`);
      } else {
        await prisma.role.update({
          where: { id: role.id },
          data: { description: spec.description },
        });
        console.log(`  updated  ${spec.name}`);
      }

      // Rewrite permissions wholesale so the role always matches the spec,
      // rather than accumulating stale rows from earlier structures.
      await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
      await prisma.rolePermission.createMany({
        data: Object.entries(spec.perms).map(([module, allowed]) => ({
          roleId: role!.id,
          module: module as AppModule,
          canView: !!allowed,
          canEdit: !!allowed && !spec.viewOnly,
          canDelete: !!allowed && !spec.viewOnly,
        })),
      });
    }

    // Anything outside the six — remove it if unused, report it if not.
    const keepNames = ROLES.map((r) => r.name);
    const extras = await prisma.role.findMany({
      where: { companyId: company.id, name: { notIn: keepNames } },
      include: { _count: { select: { users: true } } },
    });

    for (const extra of extras) {
      if (extra._count.users > 0) {
        console.log(
          `  KEPT     ${extra.name} — ${extra._count.users} user(s) still assigned. ` +
          `Reassign them first, then re-run this script.`,
        );
        continue;
      }
      await prisma.rolePermission.deleteMany({ where: { roleId: extra.id } });
      await prisma.role.delete({ where: { id: extra.id } });
      console.log(`  removed  ${extra.name}`);
    }
  }

  console.log("\nDone. Anyone currently signed in must sign out and back in — " +
    "permissions are read into the session token at login.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
