# Invergis HRMS — Next.js/NestJS migration

Migration of the original single-file HTML/Bootstrap/localStorage HRMS to a
Next.js 15 + NestJS + PostgreSQL/Prisma + Redis enterprise stack.

Read **`docs/MIGRATION_PLAN.md`** first — it tracks progress module by module
and flags a few things that need your confirmation before continuing (a
handful of requested modules, like Attendance/Leave/Recruitment/Performance,
don't exist in the source app).

## Quick start

```bash
pnpm install
cp .env.example .env
pnpm db:migrate
pnpm db:seed
pnpm dev
```

- Web: http://localhost:3000 (redirects to `/login`)
- API + Swagger docs: http://localhost:4000/api/docs
- Seeded login: `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from `.env` (if the password is empty, `pnpm db:seed` generates one and prints it)

## What's built so far

- **Module 1 — Project Setup**: Turborepo monorepo, complete Prisma schema
  covering every entity in the original app, seed script loading the exact
  original demo data.
- **Module 2 — Authentication**: email/password login, TOTP-based MFA,
  forgot/reset password, JWT access + refresh tokens with rotation, RBAC
  (role + per-module permission matrix), account lockout after repeated
  failures, audit logging, protected Next.js routes via middleware.

See `docs/DATA_MODEL_NOTES.md` for how each old-app data structure maps to
the new Prisma models.

## Note on this environment

This scaffold was generated without network access, so it hasn't been
`npm install`ed, migrated against a live Postgres, or run — review it as a
correct, ready-to-run starting point, not a tested deployment. Typecheck and
run it locally before building on top of it.
