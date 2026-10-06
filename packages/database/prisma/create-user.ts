/**
 * Creates a login user against an existing company + role.
 *
 * Run with: pnpm db:create-user -- --name "Jane Doe" --email jane@invergis.com --password "Secret123!" --role "HR Manager"
 */
import { createPrismaClient } from "../src";
import * as bcrypt from "bcrypt";

const prisma = createPrismaClient();

function getArg(flag: string): string | undefined {
  const i = process.argv.indexOf(flag);
  return i !== -1 ? process.argv[i + 1] : undefined;
}

async function main() {
  const name = getArg("--name");
  const email = getArg("--email");
  const password = getArg("--password");
  const roleName = getArg("--role");

  if (!name || !email || !password || !roleName) {
    console.error(
      'Usage: pnpm db:create-user -- --name "Jane Doe" --email jane@invergis.com --password "Secret123!" --role "HR Manager"'
    );
    console.error("Available roles: Administrator, HR Manager, Finance Manager, Recruiter, Bench Sales Recruiter, Employee");
    process.exit(1);
  }

  const company = await prisma.company.findFirst({ orderBy: { createdAt: "asc" } });
  if (!company) {
    console.error("No company found — run `pnpm db:seed` first.");
    process.exit(1);
  }

  const role = await prisma.role.findFirst({ where: { companyId: company.id, name: roleName } });
  if (!role) {
    console.error(`Role "${roleName}" not found for company "${company.name}".`);
    process.exit(1);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.error(`A user with email ${email} already exists.`);
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { companyId: company.id, name, email, passwordHash, roleId: role.id },
  });

  console.log(`Created user: ${user.email} (role: ${role.name})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
