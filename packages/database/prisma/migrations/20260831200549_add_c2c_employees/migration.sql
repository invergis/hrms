-- CreateEnum
CREATE TYPE "C2CStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'COMPLETED');

-- CreateEnum
CREATE TYPE "C2CTimesheetStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'APPROVED', 'INVOICED');

-- CreateEnum
CREATE TYPE "C2CInvoiceStatus" AS ENUM ('DRAFT', 'SENT', 'PAID', 'OVERDUE');

-- CreateEnum
CREATE TYPE "C2CPaymentStatus" AS ENUM ('DRAFT', 'SENT', 'PAID');

-- CreateTable
CREATE TABLE "c2c_consultants" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "consultantCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "initials" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "employerVendorId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "project" TEXT,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "billingRate" DECIMAL(10,2) NOT NULL,
    "payRate" DECIMAL(10,2) NOT NULL,
    "paymentTerms" TEXT DEFAULT 'Net 30',
    "status" "C2CStatus" NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "c2c_consultants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "c2c_timesheets" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "consultantId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "label" TEXT NOT NULL,
    "totalHours" DECIMAL(6,2) NOT NULL,
    "notes" TEXT,
    "status" "C2CTimesheetStatus" NOT NULL DEFAULT 'DRAFT',
    "submittedAt" TIMESTAMP(3),
    "submittedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "approvedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "c2c_timesheets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "c2c_timesheet_entries" (
    "id" TEXT NOT NULL,
    "timesheetId" TEXT NOT NULL,
    "workDate" DATE NOT NULL,
    "hours" DECIMAL(6,2) NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "c2c_timesheet_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "c2c_invoices" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "invoiceDate" TIMESTAMP(3) NOT NULL,
    "totalAmount" DECIMAL(12,2) NOT NULL,
    "status" "C2CInvoiceStatus" NOT NULL DEFAULT 'DRAFT',
    "sentDate" TIMESTAMP(3),
    "paidDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "c2c_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "c2c_invoice_line_items" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "consultantId" TEXT NOT NULL,
    "timesheetId" TEXT NOT NULL,
    "hoursWorked" DECIMAL(8,2) NOT NULL,
    "rate" DECIMAL(10,2) NOT NULL,
    "subtotal" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "c2c_invoice_line_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "c2c_payments" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "vendorId" TEXT NOT NULL,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "paymentNumber" TEXT NOT NULL,
    "paymentDate" TIMESTAMP(3) NOT NULL,
    "totalAmount" DECIMAL(12,2) NOT NULL,
    "status" "C2CPaymentStatus" NOT NULL DEFAULT 'DRAFT',
    "sentDate" TIMESTAMP(3),
    "paidDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "c2c_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "c2c_payment_line_items" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "consultantId" TEXT NOT NULL,
    "timesheetId" TEXT NOT NULL,
    "hoursWorked" DECIMAL(8,2) NOT NULL,
    "rate" DECIMAL(10,2) NOT NULL,
    "subtotal" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "c2c_payment_line_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "c2c_consultants_companyId_status_idx" ON "c2c_consultants"("companyId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "c2c_consultants_companyId_consultantCode_key" ON "c2c_consultants"("companyId", "consultantCode");

-- CreateIndex
CREATE INDEX "c2c_timesheets_companyId_status_idx" ON "c2c_timesheets"("companyId", "status");

-- CreateIndex
CREATE INDEX "c2c_timesheets_clientId_periodStart_idx" ON "c2c_timesheets"("clientId", "periodStart");

-- CreateIndex
CREATE UNIQUE INDEX "c2c_timesheets_consultantId_clientId_periodStart_periodEnd_key" ON "c2c_timesheets"("consultantId", "clientId", "periodStart", "periodEnd");

-- CreateIndex
CREATE INDEX "c2c_timesheet_entries_timesheetId_idx" ON "c2c_timesheet_entries"("timesheetId");

-- CreateIndex
CREATE UNIQUE INDEX "c2c_timesheet_entries_timesheetId_workDate_key" ON "c2c_timesheet_entries"("timesheetId", "workDate");

-- CreateIndex
CREATE INDEX "c2c_invoices_companyId_idx" ON "c2c_invoices"("companyId");

-- CreateIndex
CREATE INDEX "c2c_invoices_clientId_idx" ON "c2c_invoices"("clientId");

-- CreateIndex
CREATE INDEX "c2c_invoices_status_idx" ON "c2c_invoices"("status");

-- CreateIndex
CREATE UNIQUE INDEX "c2c_invoices_clientId_periodStart_periodEnd_key" ON "c2c_invoices"("clientId", "periodStart", "periodEnd");

-- CreateIndex
CREATE UNIQUE INDEX "c2c_invoice_line_items_timesheetId_key" ON "c2c_invoice_line_items"("timesheetId");

-- CreateIndex
CREATE INDEX "c2c_invoice_line_items_invoiceId_idx" ON "c2c_invoice_line_items"("invoiceId");

-- CreateIndex
CREATE INDEX "c2c_invoice_line_items_consultantId_idx" ON "c2c_invoice_line_items"("consultantId");

-- CreateIndex
CREATE INDEX "c2c_payments_companyId_idx" ON "c2c_payments"("companyId");

-- CreateIndex
CREATE INDEX "c2c_payments_vendorId_idx" ON "c2c_payments"("vendorId");

-- CreateIndex
CREATE INDEX "c2c_payments_status_idx" ON "c2c_payments"("status");

-- CreateIndex
CREATE UNIQUE INDEX "c2c_payments_vendorId_periodStart_periodEnd_key" ON "c2c_payments"("vendorId", "periodStart", "periodEnd");

-- CreateIndex
CREATE UNIQUE INDEX "c2c_payment_line_items_timesheetId_key" ON "c2c_payment_line_items"("timesheetId");

-- CreateIndex
CREATE INDEX "c2c_payment_line_items_paymentId_idx" ON "c2c_payment_line_items"("paymentId");

-- CreateIndex
CREATE INDEX "c2c_payment_line_items_consultantId_idx" ON "c2c_payment_line_items"("consultantId");

-- AddForeignKey
ALTER TABLE "c2c_consultants" ADD CONSTRAINT "c2c_consultants_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_consultants" ADD CONSTRAINT "c2c_consultants_employerVendorId_fkey" FOREIGN KEY ("employerVendorId") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_consultants" ADD CONSTRAINT "c2c_consultants_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_timesheets" ADD CONSTRAINT "c2c_timesheets_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_timesheets" ADD CONSTRAINT "c2c_timesheets_consultantId_fkey" FOREIGN KEY ("consultantId") REFERENCES "c2c_consultants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_timesheets" ADD CONSTRAINT "c2c_timesheets_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_timesheet_entries" ADD CONSTRAINT "c2c_timesheet_entries_timesheetId_fkey" FOREIGN KEY ("timesheetId") REFERENCES "c2c_timesheets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_invoices" ADD CONSTRAINT "c2c_invoices_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_invoices" ADD CONSTRAINT "c2c_invoices_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_invoice_line_items" ADD CONSTRAINT "c2c_invoice_line_items_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "c2c_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_invoice_line_items" ADD CONSTRAINT "c2c_invoice_line_items_consultantId_fkey" FOREIGN KEY ("consultantId") REFERENCES "c2c_consultants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_invoice_line_items" ADD CONSTRAINT "c2c_invoice_line_items_timesheetId_fkey" FOREIGN KEY ("timesheetId") REFERENCES "c2c_timesheets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_payments" ADD CONSTRAINT "c2c_payments_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_payments" ADD CONSTRAINT "c2c_payments_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_payment_line_items" ADD CONSTRAINT "c2c_payment_line_items_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "c2c_payments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_payment_line_items" ADD CONSTRAINT "c2c_payment_line_items_consultantId_fkey" FOREIGN KEY ("consultantId") REFERENCES "c2c_consultants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_payment_line_items" ADD CONSTRAINT "c2c_payment_line_items_timesheetId_fkey" FOREIGN KEY ("timesheetId") REFERENCES "c2c_timesheets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
