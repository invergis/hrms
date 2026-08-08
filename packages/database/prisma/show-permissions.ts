/**
 * Prints the permission matrix as actually stored, so what's in the database
 * can be compared against what's expected.
 *
 * Run with:
 *   pnpm --filter @invergis/database exec tsx prisma/show-permissions.ts
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const roles = await prisma.role.findMany({
    include: { permissions: { orderBy: { module: "asc" } }, _count: { select: { users: true } } },
    orderBy: { name: "asc" },
  });

  for (const role of roles) {
    console.log(`\n${role.name}  (${role._count.users} user(s))`);
    if (role.permissions.length === 0) {
      console.log("  no permission rows");
      continue;
    }
    for (const p of role.permissions) {
      const flags = [
        p.canView ? "view" : null,
        p.canEdit ? "edit" : null,
        p.canDelete ? "delete" : null,
      ].filter(Boolean).join(", ") || "none";
      console.log(`  ${p.module.padEnd(14)} ${flags}`);
    }
  }
  console.log("");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
