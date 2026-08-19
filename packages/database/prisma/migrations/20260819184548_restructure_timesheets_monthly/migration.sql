-- CreateEnum
CREATE TYPE "TimesheetStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'APPROVED', 'INVOICED');

-- DropForeignKey
ALTER TABLE "invoices" DROP CONSTRAINT "invoices_periodId_fkey";

-- DropForeignKey
ALTER TABLE "timesheet_entries" DROP CONSTRAINT "timesheet_entries_companyId_fkey";

-- DropForeignKey
ALTER TABLE "timesheet_entries" DROP CONSTRAINT "timesheet_entries_employeeId_fkey";

-- DropForeignKey
ALTER TABLE "timesheet_entries" DROP CONSTRAINT "timesheet_entries_invoiceLineItemId_fkey";

-- DropForeignKey
ALTER TABLE "timesheet_entries" DROP CONSTRAINT "timesheet_entries_periodId_fkey";

-- DropForeignKey
ALTER TABLE "timesheet_entries" DROP CONSTRAINT "timesheet_entries_vendorId_fkey";

-- DropForeignKey
ALTER TABLE "timesheet_periods" DROP CONSTRAINT "timesheet_periods_companyId_fkey";

-- DropIndex
DROP INDEX "invoices_vendorId_periodId_key";

-- DropIndex
DROP INDEX "timesheet_entries_companyId_idx";

-- DropIndex
DROP INDEX "timesheet_entries_employeeId_idx";

-- DropIndex
DROP INDEX "timesheet_entries_periodId_idx";

-- DropIndex
DROP INDEX "timesheet_entries_vendorId_idx";

-- DropIndex
DROP INDEX "timesheet_entries_workDate_idx";

-- AlterTable
ALTER TABLE "invoice_line_items" ADD COLUMN     "timesheetId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "invoices" DROP COLUMN "periodId",
ADD COLUMN     "periodEnd" DATE NOT NULL,
ADD COLUMN     "periodStart" DATE NOT NULL;

-- AlterTable
ALTER TABLE "timesheet_entries" DROP COLUMN "companyId",
DROP COLUMN "employeeId",
DROP COLUMN "invoiceLineItemId",
DROP COLUMN "periodId",
DROP COLUMN "source",
DROP COLUMN "vendorId",
ADD COLUMN     "timesheetId" TEXT NOT NULL,
ALTER COLUMN "workDate" SET DATA TYPE DATE;

-- DropTable
DROP TABLE "timesheet_periods";

-- DropEnum
DROP TYPE "TimesheetPeriodStatus";

-- CreateTable
CREATE TABLE "timesheets" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "vendorId" TEXT NOT NULL,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "label" TEXT NOT NULL,
    "totalHours" DECIMAL(6,2) NOT NULL,
    "notes" TEXT,
    "status" "TimesheetStatus" NOT NULL DEFAULT 'DRAFT',
    "source" "TimesheetSource" NOT NULL DEFAULT 'MANUAL',
    "submittedAt" TIMESTAMP(3),
    "submittedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "approvedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "timesheets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "timesheets_companyId_status_idx" ON "timesheets"("companyId", "status");

-- CreateIndex
CREATE INDEX "timesheets_vendorId_periodStart_idx" ON "timesheets"("vendorId", "periodStart");

-- CreateIndex
CREATE UNIQUE INDEX "timesheets_employeeId_vendorId_periodStart_periodEnd_key" ON "timesheets"("employeeId", "vendorId", "periodStart", "periodEnd");

-- CreateIndex
CREATE UNIQUE INDEX "invoice_line_items_timesheetId_key" ON "invoice_line_items"("timesheetId");

-- CreateIndex
CREATE UNIQUE INDEX "invoices_vendorId_periodStart_periodEnd_key" ON "invoices"("vendorId", "periodStart", "periodEnd");

-- CreateIndex
CREATE INDEX "timesheet_entries_timesheetId_idx" ON "timesheet_entries"("timesheetId");

-- CreateIndex
CREATE UNIQUE INDEX "timesheet_entries_timesheetId_workDate_key" ON "timesheet_entries"("timesheetId", "workDate");

-- AddForeignKey
ALTER TABLE "timesheets" ADD CONSTRAINT "timesheets_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timesheets" ADD CONSTRAINT "timesheets_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "employees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timesheets" ADD CONSTRAINT "timesheets_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timesheet_entries" ADD CONSTRAINT "timesheet_entries_timesheetId_fkey" FOREIGN KEY ("timesheetId") REFERENCES "timesheets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice_line_items" ADD CONSTRAINT "invoice_line_items_timesheetId_fkey" FOREIGN KEY ("timesheetId") REFERENCES "timesheets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

