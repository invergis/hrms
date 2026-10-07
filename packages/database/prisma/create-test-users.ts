/**
 * Creates one login per role so permission scoping can actually be tested.
 *
 * Checking that permission checkboxes save is not the same as checking that
 * they block anything. This gives you a real account per role to sign in as.
 *
 * All accounts share one password: TEST_USERS_PASSWORD from the environment,
 * or a random one printed at the end if that is unset.
 *
 * These are test accounts with a known password — remove them before any
 * production deploy with `--clean`.
 *
 * Run with:
 *   pnpm --filter @invergis/database exec tsx prisma/create-test-users.ts
 *   pnpm --filter @invergis/database exec tsx prisma/create-test-users.ts --clean
 */
import { createPrismaClient } from "../src";
import * as bcrypt from "bcrypt";
import { randomBytes } from "crypto";

const prisma = createPrismaClient();

const PASSWORD = process.env.TEST_USERS_PASSWORD || randomBytes(12).toString("base64url");
const EMAIL_DOMAIN = "test.invergis.local"; // clearly not a real domain

const USERS = [
  { role: "HR Manager", email: `hr@${EMAIL_DOMAIN}`, name: "Test HR Manager" },
  { role: "Finance Manager", email: `finance@${EMAIL_DOMAIN}`, name: "Test Finance Manager" },
  { role: "Recruiter", email: `recruiter@${EMAIL_DOMAIN}`, name: "Test Recruiter" },
  { role: "Bench Sales Recruiter", email: `benchsales@${EMAIL_DOMAIN}`, name: "Test Bench Sales Recruiter" },
  { role: "Employee", email: `employee@${EMAIL_DOMAIN}`, name: "Test Employee" },
];

async function main() {
  const company = await prisma.company.findFirst();
  if (!company) {
    console.error("No company found. Run `pnpm db:seed` first.");
    process.exit(1);
  }

  if (process.argv.includes("--clean")) {
    const deleted = await prisma.user.deleteMany({
      where: { email: { endsWith: `@${EMAIL_DOMAIN}` } },
    });
    console.log(`Removed ${deleted.count} test user(s).`);
    return;
  }

  const passwordHash = await bcrypt.hash(PASSWORD, 12);
  const created: string[] = [];
  const skipped: string[] = [];

  for (const u of USERS) {
    const role = await prisma.role.findFirst({
      where: { companyId: company.id, name: u.role },
    });

    if (!role) {
      skipped.push(`${u.role} — role not found; run reconcile-roles.ts first`);
      continue;
    }

    const existing = await prisma.user.findUnique({ where: { email: u.email } });
    if (existing) {
      // Reset the password and role in case either drifted.
      await prisma.user.update({
        where: { id: existing.id },
        data: { passwordHash, roleId: role.id, isActive: true },
      });
      created.push(`${u.email} (updated)`);
      continue;
    }

    await prisma.user.create({
      data: {
        companyId: company.id,
        email: u.email,
        name: u.name,
        passwordHash,
        roleId: role.id,
        isActive: true,
        mfaEnabled: false,
      },
    });
    created.push(u.email);
  }

  console.log("\nTest accounts ready — password for all: " + PASSWORD + "\n");
  for (const c of created) console.log("  " + c);
  if (skipped.length) {
    console.log("\nSkipped:");
    for (const s of skipped) console.log("  " + s);
  }

  console.log(`
What to check for each account:

  hr@${EMAIL_DOMAIN}
    reach:  Employees, Recruitment, Payroll, Reports
    blocked: Expenses, Revenue, Bench Sales, Settings

  finance@${EMAIL_DOMAIN}
    reach:  Payroll, Expenses, Revenue, Reports
    blocked: Employees, Recruitment, Bench Sales, Settings

  recruiter@${EMAIL_DOMAIN}
    reach:  Recruitment (all pages), Reports
    blocked: Employees, Payroll, Expenses, Revenue, Bench Sales, Settings

  benchsales@${EMAIL_DOMAIN}
    reach:  Bench Sales (all pages), Reports
    blocked: Employees, Payroll, Recruitment, Settings

  employee@${EMAIL_DOMAIN}
    reach:  Dashboard only
    blocked: everything else

Blocked pages should explain the restriction, not show a blank screen or crash.
The sidebar should also hide links the role cannot use.

Remove these accounts when done:
  pnpm --filter @invergis/database exec tsx prisma/create-test-users.ts --clean
`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
