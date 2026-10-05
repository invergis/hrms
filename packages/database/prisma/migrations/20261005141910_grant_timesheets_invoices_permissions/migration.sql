-- Give every existing role access to the new modules, copied from the closest
-- existing module: TIMESHEETS follows PAYROLL, INVOICES follows REVENUE.
-- Separate from the migration that adds the enum values, because Postgres
-- won't use a new enum value inside the transaction that created it.
-- ON CONFLICT keeps this safe to run against a role that already has a row.
INSERT INTO "role_permissions" ("id", "roleId", "module", "canView", "canEdit", "canDelete")
SELECT gen_random_uuid()::text, rp."roleId", 'TIMESHEETS', rp."canView", rp."canEdit", rp."canDelete"
FROM "role_permissions" rp
WHERE rp."module" = 'PAYROLL'
ON CONFLICT ("roleId", "module") DO NOTHING;

INSERT INTO "role_permissions" ("id", "roleId", "module", "canView", "canEdit", "canDelete")
SELECT gen_random_uuid()::text, rp."roleId", 'INVOICES', rp."canView", rp."canEdit", rp."canDelete"
FROM "role_permissions" rp
WHERE rp."module" = 'REVENUE'
ON CONFLICT ("roleId", "module") DO NOTHING;
