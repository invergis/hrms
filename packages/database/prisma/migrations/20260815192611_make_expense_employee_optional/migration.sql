-- DropForeignKey
ALTER TABLE "expense_records" DROP CONSTRAINT "expense_records_employeeId_fkey";

-- AlterTable
ALTER TABLE "expense_records" ALTER COLUMN "employeeId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "expense_records" ADD CONSTRAINT "expense_records_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;
