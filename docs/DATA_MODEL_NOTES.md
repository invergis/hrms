# Data model mapping — old app → new schema

Quick reference for reviewing `packages/database/prisma/schema.prisma` against
the original `localStorage` arrays.

| Old app (JS) | New model | Notes |
|---|---|---|
| `currentUser = {name, role}` | `User` + `Role` | Real auth now: email/password hash, MFA, refresh token |
| `roles[]` | `Role` | One row per company instead of a shared array |
| `permissions[roleId][module]` | `RolePermission` | Split into `canView`/`canEdit`/`canDelete` instead of a single boolean, since the old UI already showed/hid actions at that granularity |
| `employees[]` | `Employee` | `employeeIndex` (array position) replaced with a real `id` (cuid) FK everywhere it was used to link payroll/expenses/revenue to an employee |
| `employee.deleted` (boolean-ish) | `Employee.deleted` (`DeletionState` enum: `NONE`/`SOFT`/`PERMANENT`) | Old app used soft vs. permanent delete with a reason; preserved as-is |
| `payroll[]` + `calcPayroll()` | `PayrollRecord` | `gross`/`net`/`expense` are now persisted columns (calculated at write time via the ported `calcPayroll()` in `packages/shared`), not recomputed on every render |
| `expenses[]` | `ExpenseRecord` | `receiptUrl` (base64/local) → `receiptS3Key` (AWS S3 object key) |
| `revenue[]` + `computeRevenueTotals()` | `RevenueRecord` | Same persisted-vs-derived change as payroll |
| `reports[]` | `Report` | Saved report configs; actual generation/export logic lands in Module 12 |
| `companySettings` | `Company` | |
| `payrollSettings` / `expenseSettings` / `revenueSettings` | `PayrollSettings` / `ExpenseSettings` / `RevenueSettings` | One row per company (was one shared object) |
| `emailSettings` / `smsSettings` | `EmailSettings` / `SmsSettings` | **Credentials are no longer stored directly** — `passwordSecretRef` / `apiKeySecretRef` point to AWS Secrets Manager / SSM entries instead of holding plaintext, since the old app stored these in plain localStorage |
| `notificationSettings[]` | `NotificationSetting` | Same key/label/description/enabled shape |
| `securitySettings` | `SecuritySettings` | `pwdLength` → `minPasswordLength`, etc. Now actually enforced server-side (password reset, lockout) instead of just being a display setting |
| `backups[]` | `Backup` | `size` string ("2.4 MB") → `sizeBytes` (BigInt), `s3Key` added since backups now really go somewhere |
| `systemLogs[]` | `SystemLog` | |
| `auditLogs[]` | `AuditLog` | Now actually populated by real actions (login, password reset, and — as each module lands — create/update/delete/approve) rather than being static seed data |

## Fields intentionally handled differently

- **SSN**: the old app already stored a masked value (`XXX-XX-1234`), which is
  preserved in the seed data. `Employee.ssn` should get column-level
  encryption (e.g. `pgcrypto` or app-layer AES) before any real SSNs are
  entered — flagged as a TODO for the Employee Management module.
- **Photos / receipts**: the old app had no real file storage. `photoS3Key`
  and `receiptS3Key` are added so these upload to AWS S3 going forward.
