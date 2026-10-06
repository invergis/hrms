import "dotenv/config";
import { defineConfig } from "prisma/config";
import { dbUrl } from "./src/db-url";

// Prisma v7 no longer reads .env or takes connection URLs from schema.prisma.
// The CLI (migrate, studio) uses the direct URL; the runtime client gets the
// pooled DATABASE_URL through the pg driver adapter (see src/index.ts).
//
// Read with process.env rather than env(): env() throws when the variable is
// unset, which breaks `prisma generate` (needs no URL) under `turbo run build`,
// since turbo strips undeclared env vars from tasks.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: dbUrl("DIRECT_URL") ?? dbUrl("DATABASE_URL"),
  },
});
