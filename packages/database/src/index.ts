import { PrismaClient } from "@prisma/client";

// Reuse a single PrismaClient instance across hot reloads in dev (NestJS + Next.js
// both import this package, so this guards against exhausting Postgres connections).
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export * from "@prisma/client";
