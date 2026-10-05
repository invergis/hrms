-- CreateEnum
CREATE TYPE "PeriodTimesheetStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AppModule" ADD VALUE 'TIMESHEETS';
ALTER TYPE "AppModule" ADD VALUE 'INVOICES';

-- CreateTable
CREATE TABLE "period_timesheets" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "employeeId" TEXT,
    "consultantId" TEXT,
    "vendorName" TEXT NOT NULL,
    "regularHours" DECIMAL(6,2) NOT NULL DEFAULT 0,
    "overtimeHours" DECIMAL(6,2) NOT NULL DEFAULT 0,
    "ptoHours" DECIMAL(6,2) NOT NULL DEFAULT 0,
    "holidayHours" DECIMAL(6,2) NOT NULL DEFAULT 0,
    "billRate" DECIMAL(10,2) NOT NULL,
    "payRate" DECIMAL(10,2) NOT NULL,
    "status" "PeriodTimesheetStatus" NOT NULL DEFAULT 'DRAFT',
    "submittedAt" TIMESTAMP(3),
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "period_timesheets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "period_timesheets_companyId_periodStart_idx" ON "period_timesheets"("companyId", "periodStart");

-- CreateIndex
CREATE INDEX "period_timesheets_companyId_status_idx" ON "period_timesheets"("companyId", "status");

-- CreateIndex
CREATE INDEX "period_timesheets_employeeId_idx" ON "period_timesheets"("employeeId");

-- CreateIndex
CREATE INDEX "period_timesheets_consultantId_idx" ON "period_timesheets"("consultantId");

-- AddForeignKey
ALTER TABLE "period_timesheets" ADD CONSTRAINT "period_timesheets_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "period_timesheets" ADD CONSTRAINT "period_timesheets_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "period_timesheets" ADD CONSTRAINT "period_timesheets_consultantId_fkey" FOREIGN KEY ("consultantId") REFERENCES "c2c_consultants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- A timesheet belongs to exactly one person: a W2 employee or a C2C consultant.
ALTER TABLE "period_timesheets" ADD CONSTRAINT "period_timesheets_one_person_check"
  CHECK (num_nonnulls("employeeId", "consultantId") = 1);

-- Periods are half-months: 1st–15th or 16th–month end.
ALTER TABLE "period_timesheets" ADD CONSTRAINT "period_timesheets_half_month_check"
  CHECK (
    (EXTRACT(DAY FROM "periodStart") = 1 AND EXTRACT(DAY FROM "periodEnd") = 15
      AND date_trunc('month', "periodEnd") = date_trunc('month', "periodStart"))
    OR
    (EXTRACT(DAY FROM "periodStart") = 16
      AND "periodEnd" = (date_trunc('month', "periodStart") + INTERVAL '1 month - 1 day')::date)
  );

-- Hours and rates can't be negative.
ALTER TABLE "period_timesheets" ADD CONSTRAINT "period_timesheets_non_negative_check"
  CHECK ("regularHours" >= 0 AND "overtimeHours" >= 0 AND "ptoHours" >= 0 AND "holidayHours" >= 0
         AND "billRate" >= 0 AND "payRate" >= 0);

-- One timesheet per person, per period, per vendor. Partial indexes because a
-- plain unique constraint treats the NULL person column as always distinct.
-- Vendor is compared trimmed and case-insensitively, matching the service.
CREATE UNIQUE INDEX "period_timesheets_employee_period_vendor_key"
  ON "period_timesheets" ("companyId", "employeeId", "periodStart", lower(btrim("vendorName")))
  WHERE "employeeId" IS NOT NULL;
CREATE UNIQUE INDEX "period_timesheets_consultant_period_vendor_key"
  ON "period_timesheets" ("companyId", "consultantId", "periodStart", lower(btrim("vendorName")))
  WHERE "consultantId" IS NOT NULL;
