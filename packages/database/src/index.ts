import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { dbUrl } from "./db-url";

// Prisma v7 connects through a JS driver adapter instead of the Rust engine.
// pg's connect timeout defaults to "never"; 5s matches the old Prisma default.
export function createPrismaClient(log: ("warn" | "error")[] = ["error"]) {
  const adapter = new PrismaPg({
    connectionString: dbUrl("DATABASE_URL"),
    connectionTimeoutMillis: 5_000,
  });
  return new PrismaClient({ adapter, log });
}

// Reuse a single PrismaClient instance across hot reloads in dev (NestJS + Next.js
// both import this package, so this guards against exhausting Postgres connections).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  createPrismaClient(process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"]);

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export * from "@prisma/client";
