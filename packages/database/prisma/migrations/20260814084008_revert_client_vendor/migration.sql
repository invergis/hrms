/*
  Warnings:

  - You are about to drop the column `clientName` on the `interviews` table. All the data in the column will be lost.
  - You are about to drop the column `vendorName` on the `interviews` table. All the data in the column will be lost.
  - You are about to drop the column `clientName` on the `requirements` table. All the data in the column will be lost.
  - You are about to drop the column `clientName` on the `submissions` table. All the data in the column will be lost.
  - You are about to drop the column `vendorName` on the `submissions` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "candidates" DROP CONSTRAINT "candidates_recruiterId_fkey";

-- DropForeignKey
ALTER TABLE "consultants" DROP CONSTRAINT "consultants_accountManagerId_fkey";

-- DropForeignKey
ALTER TABLE "consultants" DROP CONSTRAINT "consultants_recruiterId_fkey";

-- DropForeignKey
ALTER TABLE "requirements" DROP CONSTRAINT "requirements_recruiterId_fkey";

-- DropForeignKey
ALTER TABLE "submissions" DROP CONSTRAINT "submissions_recruiterId_fkey";

-- AlterTable
ALTER TABLE "interviews" DROP COLUMN "clientName",
DROP COLUMN "vendorName",
ADD COLUMN     "clientId" TEXT,
ADD COLUMN     "vendorId" TEXT;

-- AlterTable
ALTER TABLE "requirements" DROP COLUMN "clientName",
ADD COLUMN     "clientId" TEXT;

-- AlterTable
ALTER TABLE "submissions" DROP COLUMN "clientName",
DROP COLUMN "vendorName",
ADD COLUMN     "clientId" TEXT,
ADD COLUMN     "primeVendorId" TEXT,
ADD COLUMN     "vendorId" TEXT;

-- AddForeignKey
ALTER TABLE "candidates" ADD CONSTRAINT "candidates_recruiterId_fkey" FOREIGN KEY ("recruiterId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "requirements" ADD CONSTRAINT "requirements_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "requirements" ADD CONSTRAINT "requirements_recruiterId_fkey" FOREIGN KEY ("recruiterId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consultants" ADD CONSTRAINT "consultants_recruiterId_fkey" FOREIGN KEY ("recruiterId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consultants" ADD CONSTRAINT "consultants_accountManagerId_fkey" FOREIGN KEY ("accountManagerId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "vendors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_primeVendorId_fkey" FOREIGN KEY ("primeVendorId") REFERENCES "vendors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_recruiterId_fkey" FOREIGN KEY ("recruiterId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interviews" ADD CONSTRAINT "interviews_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "vendors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interviews" ADD CONSTRAINT "interviews_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;
