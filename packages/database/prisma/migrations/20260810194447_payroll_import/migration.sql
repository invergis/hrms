-- CreateEnum
CREATE TYPE "PayrollImportStatus" AS ENUM ('PARSING', 'REVIEW', 'COMMITTED', 'CANCELLED', 'FAILED');

-- CreateEnum
CREATE TYPE "PayrollImportRowStatus" AS ENUM ('VALID', 'WARNING', 'ERROR', 'SKIPPED', 'IMPORTED');

-- CreateTable
CREATE TABLE "payroll_imports" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileSizeBytes" INTEGER NOT NULL,
    "s3Key" TEXT,
    "payFrequency" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "checkDate" TIMESTAMP(3) NOT NULL,
    "totalRows" INTEGER NOT NULL DEFAULT 0,
    "validRows" INTEGER NOT NULL DEFAULT 0,
    "warningRows" INTEGER NOT NULL DEFAULT 0,
    "errorRows" INTEGER NOT NULL DEFAULT 0,
    "totalGross" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "totalTax" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "totalDeductions" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "totalNet" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "totalEmployerLiability" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "totalExpense" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "status" "PayrollImportStatus" NOT NULL DEFAULT 'REVIEW',
    "failureReason" TEXT,
    "uploadedById" TEXT,
    "uploadedByName" TEXT,
    "committedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payroll_imports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payroll_import_items" (
    "id" TEXT NOT NULL,
    "importId" TEXT NOT NULL,
    "rowNumber" INTEGER NOT NULL,
    "rawName" TEXT NOT NULL,
    "rawDepartment" TEXT,
    "rawPaymentDetails" TEXT,
    "employeeId" TEXT,
    "matchMethod" TEXT,
    "matchConfidence" TEXT,
    "hours" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "grossPay" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "tax" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "deductions" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "netPay" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "employerLiability" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "totalExpense" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "status" "PayrollImportRowStatus" NOT NULL DEFAULT 'VALID',
    "issues" JSONB NOT NULL DEFAULT '[]',
    "wasEdited" BOOLEAN NOT NULL DEFAULT false,
    "payrollRecordId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payroll_import_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "payroll_imports_companyId_createdAt_idx" ON "payroll_imports"("companyId", "createdAt");

-- CreateIndex
CREATE INDEX "payroll_import_items_importId_status_idx" ON "payroll_import_items"("importId", "status");

-- AddForeignKey
ALTER TABLE "payroll_imports" ADD CONSTRAINT "payroll_imports_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payroll_import_items" ADD CONSTRAINT "payroll_import_items_importId_fkey" FOREIGN KEY ("importId") REFERENCES "payroll_imports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payroll_import_items" ADD CONSTRAINT "payroll_import_items_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;
