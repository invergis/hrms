-- DropForeignKey
ALTER TABLE "c2c_consultants" DROP CONSTRAINT "c2c_consultants_clientId_fkey";

-- DropForeignKey
ALTER TABLE "c2c_consultants" DROP CONSTRAINT "c2c_consultants_employerVendorId_fkey";

-- DropForeignKey
ALTER TABLE "c2c_invoices" DROP CONSTRAINT "c2c_invoices_clientId_fkey";

-- DropForeignKey
ALTER TABLE "c2c_payments" DROP CONSTRAINT "c2c_payments_vendorId_fkey";

-- DropForeignKey
ALTER TABLE "c2c_timesheets" DROP CONSTRAINT "c2c_timesheets_clientId_fkey";

-- DropIndex
DROP INDEX "c2c_payments_vendorId_idx";

-- DropIndex
DROP INDEX "c2c_payments_vendorId_periodStart_periodEnd_key";

-- AlterTable
ALTER TABLE "c2c_consultants" DROP COLUMN "employerVendorId",
ADD COLUMN     "employerName" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "c2c_payments" DROP COLUMN "vendorId",
ADD COLUMN     "employerName" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "c2c_vendors" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "vendorCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contactName" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "country" TEXT DEFAULT 'USA',
    "status" "PartnerStatus" NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "c2c_vendors_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "c2c_vendors_companyId_status_idx" ON "c2c_vendors"("companyId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "c2c_vendors_companyId_vendorCode_key" ON "c2c_vendors"("companyId", "vendorCode");

-- CreateIndex
CREATE INDEX "c2c_payments_employerName_idx" ON "c2c_payments"("employerName");

-- CreateIndex
CREATE UNIQUE INDEX "c2c_payments_companyId_employerName_periodStart_periodEnd_key" ON "c2c_payments"("companyId", "employerName", "periodStart", "periodEnd");

-- AddForeignKey
ALTER TABLE "c2c_vendors" ADD CONSTRAINT "c2c_vendors_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_consultants" ADD CONSTRAINT "c2c_consultants_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "c2c_vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_timesheets" ADD CONSTRAINT "c2c_timesheets_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "c2c_vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "c2c_invoices" ADD CONSTRAINT "c2c_invoices_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "c2c_vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

