/**
 * Shows every company in the database and how much data each holds.
 *
 * Multiple companies usually means `pnpm db:seed` was run more than once —
 * each run creates a new one. That splits data in confusing ways: scripts
 * using findFirst() write to one company while your login belongs to another,
 * so records appear "missing" when they're really in a sibling tenant.
 *
 * Read-only. Nothing is modified.
 *
 * Run with:
 *   pnpm --filter @invergis/database exec tsx prisma/show-companies.ts
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const companies = await prisma.company.findMany({ orderBy: { createdAt: "asc" } });

  if (companies.length === 1) {
    console.log("One company — nothing to untangle.\n");
  } else {
    console.log(`\n${companies.length} companies found. Data is split between them.\n`);
  }

  for (const c of companies) {
    const [employees, users, roles, payroll, expenses, revenue,
           vendors, clients, requirements, consultants, submissions, candidates] =
      await Promise.all([
        prisma.employee.count({ where: { companyId: c.id } }),
        prisma.user.count({ where: { companyId: c.id } }),
        prisma.role.count({ where: { companyId: c.id } }),
        prisma.payrollRecord.count({ where: { employee: { companyId: c.id } } }),
        prisma.expenseRecord.count({ where: { employee: { companyId: c.id } } }),
        prisma.revenueRecord.count({ where: { companyId: c.id } }),
        prisma.vendor.count({ where: { companyId: c.id } }),
        prisma.client.count({ where: { companyId: c.id } }),
        prisma.requirement.count({ where: { companyId: c.id } }),
        prisma.consultant.count({ where: { companyId: c.id } }),
        prisma.submission.count({ where: { companyId: c.id } }),
        prisma.candidate.count({ where: { companyId: c.id } }),
      ]);

    const total = employees + users + payroll + expenses + revenue +
                  vendors + clients + requirements + consultants + submissions + candidates;

    console.log(`${c.name}`);
    console.log(`  id:        ${c.id}`);
    console.log(`  created:   ${c.createdAt.toISOString().slice(0, 19).replace("T", " ")}`);
    console.log(`  users:     ${users}${users === 0 ? "  ← nobody can log into this one" : ""}`);
    console.log(`  roles:     ${roles}`);
    console.log(`  employees: ${employees}   payroll: ${payroll}   expenses: ${expenses}   revenue: ${revenue}`);
    console.log(`  vendors:   ${vendors}   clients: ${clients}   requirements: ${requirements}`);
    console.log(`  consultants: ${consultants}   submissions: ${submissions}   candidates: ${candidates}`);
    console.log(`  ${total === 0 ? "EMPTY — safe to remove" : `total records: ${total}`}`);
    console.log("");
  }

  // Which company do the login accounts actually belong to?
  const users = await prisma.user.findMany({
    select: { email: true, companyId: true },
    orderBy: { email: "asc" },
  });
  if (users.length) {
    console.log("Logins by company:");
    const byCompany = new Map<string, string[]>();
    users.forEach((u) => {
      if (!byCompany.has(u.companyId)) byCompany.set(u.companyId, []);
      byCompany.get(u.companyId)!.push(u.email);
    });
    for (const [companyId, emails] of byCompany) {
      const name = companies.find((c) => c.id === companyId)?.name ?? "(unknown)";
      console.log(`  ${name} — ${emails.join(", ")}`);
    }
    console.log("");
  }

  if (companies.length > 1) {
    console.log("To remove duplicates with no users and no data:");
    console.log("  ...show-companies.ts --remove-empty");
    console.log("To also remove companies that have no users but do hold data:");
    console.log("  ...show-companies.ts --remove-orphaned\n");
  }

  const removeEmpty = process.argv.includes("--remove-empty");
  const removeOrphaned = process.argv.includes("--remove-orphaned");

  if (removeEmpty || removeOrphaned) {
    let removed = 0;

    for (const c of companies) {
      const userCount = await prisma.user.count({ where: { companyId: c.id } });

      // A company with users is live — never touched, whatever the flags say.
      if (userCount > 0) continue;

      const employees = await prisma.employee.count({ where: { companyId: c.id } });
      const vendors = await prisma.vendor.count({ where: { companyId: c.id } });
      const consultants = await prisma.consultant.count({ where: { companyId: c.id } });
      const hasData = employees > 0 || vendors > 0 || consultants > 0;

      if (hasData && !removeOrphaned) {
        console.log(
          `Skipped ${c.name} (${c.id}) — no users, but holds ${employees} employee(s), ` +
          `${vendors} vendor(s), ${consultants} consultant(s).\n` +
          `  Nobody can log into it, so this data is unreachable. To delete it anyway:\n` +
          `    ...show-companies.ts --remove-orphaned`,
        );
        continue;
      }

      // Children first — foreign keys would otherwise block the delete.
      await prisma.payrollRecord.deleteMany({ where: { employee: { companyId: c.id } } });
      await prisma.expenseRecord.deleteMany({ where: { employee: { companyId: c.id } } });
      // Vendor invoices first: they hold revenue records (cascade) and block
      // deleting the timesheets they bill.
      await prisma.vendorInvoice.deleteMany({ where: { companyId: c.id } });
      await prisma.revenueRecord.deleteMany({ where: { companyId: c.id } });
      await prisma.employeeDocument.deleteMany({ where: { employee: { companyId: c.id } } });
      await prisma.employeeActivity.deleteMany({ where: { employee: { companyId: c.id } } });
      await prisma.employee.deleteMany({ where: { companyId: c.id } });
      await prisma.rolePermission.deleteMany({ where: { role: { companyId: c.id } } });
      await prisma.role.deleteMany({ where: { companyId: c.id } });
      await prisma.company.delete({ where: { id: c.id } });

      console.log(`Removed ${c.name} (${c.id})${hasData ? ` and its ${employees} orphaned employee(s)` : ""}`);
      removed++;
    }

    console.log(removed === 0
      ? "\nNothing removed."
      : `\nRemoved ${removed} compan${removed === 1 ? "y" : "ies"}.`);
  }
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
