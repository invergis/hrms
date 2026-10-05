-- CreateEnum
CREATE TYPE "VendorInvoiceStatus" AS ENUM ('DRAFT', 'SENT', 'PARTIALLY_PAID', 'PAID', 'OVERDUE');

-- DropForeignKey
ALTER TABLE "revenue_records" DROP CONSTRAINT "revenue_records_employeeId_fkey";

-- AlterTable
-- companyId is added nullable, filled from each record's employee (every
-- existing record is W2), then made required.
ALTER TABLE "revenue_records" ADD COLUMN     "companyId" TEXT,
ADD COLUMN     "consultantId" TEXT,
ADD COLUMN     "vendorInvoiceLineId" TEXT,
ALTER COLUMN "employeeId" DROP NOT NULL;

UPDATE "revenue_records" r SET "companyId" = e."companyId"
  FROM "employees" e WHERE e."id" = r."employeeId";
ALTER TABLE "revenue_records" ALTER COLUMN "companyId" SET NOT NULL;

-- CreateTable
CREATE TABLE "vendor_invoices" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "vendorName" TEXT NOT NULL,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "issueDate" DATE NOT NULL,
    "dueDate" DATE NOT NULL,
    "subtotal" DECIMAL(12,2) NOT NULL,
    "taxAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "discount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "totalAmount" DECIMAL(12,2) NOT NULL,
    "amountReceived" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "outstandingAmount" DECIMAL(12,2) NOT NULL,
    "status" "VendorInvoiceStatus" NOT NULL DEFAULT 'DRAFT',
    "sentAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_invoice_lines" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "timesheetId" TEXT NOT NULL,
    "personName" TEXT NOT NULL,
    "periodWorked" TEXT NOT NULL,
    "hours" DECIMAL(8,2) NOT NULL,
    "rate" DECIMAL(10,2) NOT NULL,
    "lineAmount" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vendor_invoice_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_invoice_payments" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "paymentDate" DATE NOT NULL,
    "reference" TEXT,
    "method" "PaymentMethod" NOT NULL DEFAULT 'BANK_TRANSFER',
    "notes" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vendor_invoice_payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vendor_invoices_companyId_status_idx" ON "vendor_invoices"("companyId", "status");

-- CreateIndex
CREATE INDEX "vendor_invoices_companyId_vendorName_idx" ON "vendor_invoices"("companyId", "vendorName");

-- CreateIndex
CREATE INDEX "vendor_invoices_companyId_issueDate_idx" ON "vendor_invoices"("companyId", "issueDate");

-- CreateIndex
CREATE UNIQUE INDEX "vendor_invoices_companyId_invoiceNumber_key" ON "vendor_invoices"("companyId", "invoiceNumber");

-- CreateIndex
CREATE UNIQUE INDEX "vendor_invoice_lines_timesheetId_key" ON "vendor_invoice_lines"("timesheetId");

-- CreateIndex
CREATE INDEX "vendor_invoice_lines_invoiceId_idx" ON "vendor_invoice_lines"("invoiceId");

-- CreateIndex
CREATE INDEX "vendor_invoice_payments_invoiceId_idx" ON "vendor_invoice_payments"("invoiceId");

-- CreateIndex
CREATE UNIQUE INDEX "revenue_records_vendorInvoiceLineId_key" ON "revenue_records"("vendorInvoiceLineId");

-- CreateIndex
CREATE INDEX "revenue_records_companyId_invoiceDate_idx" ON "revenue_records"("companyId", "invoiceDate");

-- CreateIndex
CREATE INDEX "revenue_records_consultantId_idx" ON "revenue_records"("consultantId");

-- AddForeignKey
ALTER TABLE "revenue_records" ADD CONSTRAINT "revenue_records_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "revenue_records" ADD CONSTRAINT "revenue_records_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "revenue_records" ADD CONSTRAINT "revenue_records_consultantId_fkey" FOREIGN KEY ("consultantId") REFERENCES "c2c_consultants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "revenue_records" ADD CONSTRAINT "revenue_records_vendorInvoiceLineId_fkey" FOREIGN KEY ("vendorInvoiceLineId") REFERENCES "vendor_invoice_lines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_invoices" ADD CONSTRAINT "vendor_invoices_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_invoice_lines" ADD CONSTRAINT "vendor_invoice_lines_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "vendor_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_invoice_lines" ADD CONSTRAINT "vendor_invoice_lines_timesheetId_fkey" FOREIGN KEY ("timesheetId") REFERENCES "period_timesheets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_invoice_payments" ADD CONSTRAINT "vendor_invoice_payments_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "vendor_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- A revenue record belongs to exactly one person: a W2 employee or a C2C consultant.
ALTER TABLE "revenue_records" ADD CONSTRAINT "revenue_records_one_person_check"
  CHECK (num_nonnulls("employeeId", "consultantId") = 1);

-- Money on invoices and payments can't go negative; a payment must be positive.
ALTER TABLE "vendor_invoices" ADD CONSTRAINT "vendor_invoices_non_negative_check"
  CHECK ("subtotal" >= 0 AND "taxAmount" >= 0 AND "discount" >= 0 AND "totalAmount" >= 0
         AND "amountReceived" >= 0 AND "outstandingAmount" >= 0);
ALTER TABLE "vendor_invoice_payments" ADD CONSTRAINT "vendor_invoice_payments_positive_check"
  CHECK ("amount" > 0);
