/*
  Warnings:

  - Added the required column `companyId` to the `expense_records` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "expense_records" ADD COLUMN     "companyId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "expense_records_companyId_idx" ON "expense_records"("companyId");

-- AddForeignKey
ALTER TABLE "expense_records" ADD CONSTRAINT "expense_records_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;
