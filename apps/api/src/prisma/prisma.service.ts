import { Injectable, OnModuleInit, OnModuleDestroy } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";

// Constructs its own PrismaClient directly (via the @prisma/client dependency
// declared in this app's own package.json) rather than importing the shared
// instance from @invergis/database's raw TS source — cross-package TS-source
// imports don't reliably resolve at runtime in this monorepo setup.
@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  readonly client = new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

  async onModuleInit() {
    await this.client.$connect();
  }

  async onModuleDestroy() {
    await this.client.$disconnect();
  }
}