import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Prisma v7 no longer reads .env or takes connection URLs from schema.prisma.
// The CLI (migrate, studio) uses the direct URL; the runtime client gets the
// pooled DATABASE_URL through the pg driver adapter (see src/client.ts).
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DIRECT_URL"),
  },
});
