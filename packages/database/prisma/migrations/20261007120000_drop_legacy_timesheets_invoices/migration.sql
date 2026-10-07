-- Remove the old monthly W2 timesheets/invoices and C2C invoices. Hours are
-- entered in period_timesheets and billed through vendor_invoices now.
-- C2C timesheets stay: C2C payments are generated from them.
-- Any rows in these tables are deleted permanently.

-- DropForeignKey
ALTER TABLE "c2c_invoice_line_items" DROP CONSTRAINT "c2c_invoice_line_items_consultantId_fkey";

-- DropForeignKey
ALTER TABLE "c2c_invoice_line_items" DROP CONSTRAINT "c2c_invoice_line_items_invoiceId_fkey";

-- DropForeignKey
ALTER TABLE "c2c_invoice_line_items" DROP CONSTRAINT "c2c_invoice_line_items_timesheetId_fkey";

-- DropForeignKey
ALTER TABLE "c2c_invoices" DROP CONSTRAINT "c2c_invoices_clientId_fkey";

-- DropForeignKey
ALTER TABLE "c2c_invoices" DROP CONSTRAINT "c2c_invoices_companyId_fkey";

-- DropForeignKey
ALTER TABLE "invoice_line_items" DROP CONSTRAINT "invoice_line_items_employeeId_fkey";

-- DropForeignKey
ALTER TABLE "invoice_line_items" DROP CONSTRAINT "invoice_line_items_invoiceId_fkey";

-- DropForeignKey
ALTER TABLE "invoice_line_items" DROP CONSTRAINT "invoice_line_items_timesheetId_fkey";

-- DropForeignKey
ALTER TABLE "invoices" DROP CONSTRAINT "invoices_companyId_fkey";

-- DropForeignKey
ALTER TABLE "invoices" DROP CONSTRAINT "invoices_vendorId_fkey";

-- DropForeignKey
ALTER TABLE "timesheet_entries" DROP CONSTRAINT "timesheet_entries_timesheetId_fkey";

-- DropForeignKey
ALTER TABLE "timesheets" DROP CONSTRAINT "timesheets_companyId_fkey";

-- DropForeignKey
ALTER TABLE "timesheets" DROP CONSTRAINT "timesheets_employeeId_fkey";

-- DropForeignKey
ALTER TABLE "timesheets" DROP CONSTRAINT "timesheets_vendorId_fkey";

-- DropTable
DROP TABLE "c2c_invoice_line_items";

-- DropTable
DROP TABLE "c2c_invoices";

-- DropTable
DROP TABLE "invoice_line_items";

-- DropTable
DROP TABLE "invoices";

-- DropTable
DROP TABLE "timesheet_entries";

-- DropTable
DROP TABLE "timesheets";

-- DropEnum
DROP TYPE "C2CInvoiceStatus";

-- DropEnum
DROP TYPE "InvoiceStatus";

-- DropEnum
DROP TYPE "TimesheetSource";

-- DropEnum
DROP TYPE "TimesheetStatus";

