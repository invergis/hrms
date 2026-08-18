-- CreateEnum
CREATE TYPE "TimesheetPeriodStatus" AS ENUM ('OPEN', 'CLOSED');

-- DropIndex
DROP INDEX "invoices_vendorId_billingPeriodStart_billingPeriodEnd_key";

-- AlterTable
ALTER TABLE "invoices" DROP COLUMN "billingPeriodEnd",
DROP COLUMN "billingPeriodLabel",
DROP COLUMN "billingPeriodStart",
ADD COLUMN     "periodId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "timesheet_entries" ADD COLUMN     "periodId" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "timesheet_periods" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "label" TEXT NOT NULL,
    "status" "TimesheetPeriodStatus" NOT NULL DEFAULT 'OPEN',
    "closedAt" TIMESTAMP(3),
    "closedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "timesheet_periods_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "timesheet_periods_companyId_status_idx" ON "timesheet_periods"("companyId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "timesheet_periods_companyId_periodStart_periodEnd_key" ON "timesheet_periods"("companyId", "periodStart", "periodEnd");

-- CreateIndex
CREATE UNIQUE INDEX "invoices_vendorId_periodId_key" ON "invoices"("vendorId", "periodId");

-- CreateIndex
CREATE INDEX "timesheet_entries_periodId_idx" ON "timesheet_entries"("periodId");

-- AddForeignKey
ALTER TABLE "timesheet_periods" ADD CONSTRAINT "timesheet_periods_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timesheet_entries" ADD CONSTRAINT "timesheet_entries_periodId_fkey" FOREIGN KEY ("periodId") REFERENCES "timesheet_periods"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_periodId_fkey" FOREIGN KEY ("periodId") REFERENCES "timesheet_periods"("id") ON DELETE CASCADE ON UPDATE CASCADE;

