-- AlterEnum
BEGIN;
CREATE TYPE "AppModule_new" AS ENUM ('DASHBOARD', 'EMPLOYEES', 'RECRUITMENT', 'BENCH_SALES', 'PAYROLL', 'EXPENSES', 'REVENUE', 'REPORTS', 'SETTINGS');
ALTER TABLE "role_permissions" ALTER COLUMN "module" TYPE "AppModule_new" USING ("module"::text::"AppModule_new");
ALTER TYPE "AppModule" RENAME TO "AppModule_old";
ALTER TYPE "AppModule_new" RENAME TO "AppModule";
DROP TYPE "AppModule_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "invoice_line_items" DROP CONSTRAINT "invoice_line_items_employeeId_fkey";

-- DropForeignKey
ALTER TABLE "invoice_line_items" DROP CONSTRAINT "invoice_line_items_invoiceId_fkey";

-- DropForeignKey
ALTER TABLE "invoices" DROP CONSTRAINT "invoices_companyId_fkey";

-- DropForeignKey
ALTER TABLE "invoices" DROP CONSTRAINT "invoices_vendorId_fkey";

-- DropForeignKey
ALTER TABLE "vendor_assignments" DROP CONSTRAINT "vendor_assignments_companyId_fkey";

-- DropForeignKey
ALTER TABLE "vendor_assignments" DROP CONSTRAINT "vendor_assignments_employeeId_fkey";

-- DropForeignKey
ALTER TABLE "vendor_assignments" DROP CONSTRAINT "vendor_assignments_vendorId_fkey";

-- DropForeignKey
ALTER TABLE "work_hour_entries" DROP CONSTRAINT "work_hour_entries_companyId_fkey";

-- DropForeignKey
ALTER TABLE "work_hour_entries" DROP CONSTRAINT "work_hour_entries_employeeId_fkey";

-- DropForeignKey
ALTER TABLE "work_hour_entries" DROP CONSTRAINT "work_hour_entries_invoiceLineItemId_fkey";

-- DropForeignKey
ALTER TABLE "work_hour_entries" DROP CONSTRAINT "work_hour_entries_vendorId_fkey";

-- AlterTable
ALTER TABLE "employees" DROP COLUMN "hourlyRate";

-- AlterTable
ALTER TABLE "vendors" DROP COLUMN "billingCycle";

-- DropTable
DROP TABLE "invoice_line_items";

-- DropTable
DROP TABLE "invoices";

-- DropTable
DROP TABLE "vendor_assignments";

-- DropTable
DROP TABLE "work_hour_entries";

-- DropEnum
DROP TYPE "InvoiceStatus";

-- DropEnum
DROP TYPE "WorkHourSource";

