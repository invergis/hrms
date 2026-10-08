import { Injectable, OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

// Tolerates surrounding whitespace and quotes in the env value (e.g. a
// dashboard value pasted as "postgresql://..."), which Prisma 5 accepted but
// pg rejects. Mirrors dbUrl() in @invergis/database.
function dbUrl(name: string): string | undefined {
  const value = process.env[name]?.trim().replace(/^(['"])(.*)\1$/, "$2").trim();
  return value || undefined;
}

// Constructs its own PrismaClient directly (via the @prisma/client dependency
// declared in this app's own package.json) rather than importing the shared
// instance from @invergis/database's raw TS source — cross-package TS-source
// imports don't reliably resolve at runtime in this monorepo setup.
@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  // Prisma v7 connects through the pg driver adapter. pg's connect timeout
  // defaults to "never"; 5s matches the old Prisma default.
  readonly client = new PrismaClient({
    adapter: new PrismaPg({
      connectionString: dbUrl("DATABASE_URL"),
      connectionTimeoutMillis: 5_000,
    }),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    // The database is remote (Neon), so every query costs a round trip. Invoice
    // writes (approving, editing an approved timesheet) run dozens of queries in
    // one transaction and can exceed Prisma's 5s default, failing with "expired
    // transaction". Give them room.
    transactionOptions: { maxWait: 10_000, timeout: 30_000 },
  });

  async onModuleInit() {
    await this.client.$connect();
  }

  async onModuleDestroy() {
    await this.client.$disconnect();
  }
}