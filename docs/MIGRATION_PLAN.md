# Invergis HRMS — Migration Plan

Source: single-file HTML/CSS/Bootstrap/JS app (`Invergis - Payroll & Profitability`),
1,142 lines, state held in-memory/`localStorage`, no backend.

Target: Next.js 15 (App Router) + NestJS + PostgreSQL/Prisma + Redis + BullMQ +
Auth.js/JWT/RBAC/MFA + AWS S3 + OpenAI, as a Turborepo monorepo.

Following the module order specified in the migration brief. Each module is
built, and should be reviewed/run, before the next one starts.

| # | Module | Status | Notes |
|---|--------|--------|-------|
| 1 | Project Setup | **Done** | Monorepo, full Prisma schema, seed data, env template |
| 2 | Authentication | **Done** | Login, MFA (TOTP), forgot/reset password, JWT + refresh rotation, RBAC guard, protected routes/middleware, audit log on login/reset |
| 3 | Dashboard | **Done** | Summary cards, 6-month payroll/revenue/profit chart (Recharts), top-performers ranking — all served from real DB queries via a new `DashboardModule` |
| 4 | Employee Management | Not started | Directory, profile view/edit, soft/permanent delete with reason capture, bulk delete, photo upload to S3 |
| 5 | Payroll | **Done** | Full CRUD, search/filter (department/employee/status/method/period)/sort/pagination, summary cards, duplicate action, live gross/net/expense calc preview — matches original `calcPayroll()` logic exactly |
| 6 | Attendance | **Skipped** | Not present in the source HTML app — no existing implementation to migrate |
| 7 | Leave Management | **Skipped** | Not present in the source HTML app |
| 8 | Recruitment (ATS) | **Done** | *Net-new (not in source app)* — job postings, full candidate profiles (skills, education, experience, certifications, visa, recruiter, tags), six-stage kanban pipeline, recruiter tasks, analytics dashboard (funnel, time-to-hire, offer acceptance, source & recruiter performance, monthly trend), hire-to-employee conversion. Resume parsing + AI features pending an OpenAI key. |
| 9 | Performance | **Skipped** | Not present in the source HTML app |
| 10 | Expenses | **Done** | CRUD, search/filter by department/category/status, sort, pagination, summary cards, inline approve/reject workflow |
| 11 | Revenue | **Done** | CRUD, search/filter by department/client/status, sort, pagination, summary cards, live revenue/net/outstanding calc preview |
| 12 | Reports | **Done** | Saved report configs, live totals preview against real data, group-by aggregation (department/employee/client/project/month), CSV export, filters, delete |
| 13 | Settings | **Done** | All tabs: company, payroll/expense/revenue config, email/SMS (secrets-ref based), notification toggles, roles + permission matrix, security policy, backups, system + audit logs |
| 14 | AI Assistant | Not started | OpenAI integration: HR/Payroll/Policy assistants, report generator, resume parser, RAG knowledge base (pgvector) |
| 15 | Testing | **Done** | Unit tests for payroll/revenue calc math (front + back, cross-checked against seed data), auth security logic (MFA gating, lockout, credential validation), RBAC permission guard, employee delete branching (soft/permanent/cascade/keep). Real e2e auth flow test against a live Postgres. GitHub Actions CI runs all of it on every push. |
| 16 | Deployment | **Done** | Production Dockerfiles (multi-stage, non-root), docker-compose.prod.yml, health-check endpoint, and `docs/DEPLOYMENT.md` covering managed hosting (Vercel + Railway/Neon) and self-hosted Docker, with a production checklist and an honest list of known gaps. |

Modules 6–9 were skipped by explicit decision: the source HTML app never had
Attendance/Leave/Recruitment/Performance functionality, so there was nothing
to migrate. They can be added later as net-new modules if wanted.

## What's in this drop

```
invergis-hrms/
├── apps/
│   ├── web/        Next.js 15 app — auth pages + protected route shell
│   └── api/         NestJS app — auth module, Prisma/audit/users modules
├── packages/
│   ├── database/    Prisma schema + seed script (all existing demo data)
│   └── shared/       Zod schemas + calculation logic ported from the old app
└── docs/
```

## Running it locally

```bash
pnpm install
cp .env.example .env        # fill in DATABASE_URL, JWT secrets, etc.
pnpm db:migrate              # creates tables from schema.prisma
pnpm db:seed                  # loads the original demo data
pnpm dev                       # runs web (:3000) + api (:4000) together
```

Seeded login: `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` from `.env`, or a generated
password printed by the seed (MFA disabled
by default in seed data — enable via `mfaEnabled` on the User row to test the
MFA step).
