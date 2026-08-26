-- AlterTable
ALTER TABLE "payroll_import_items" ADD COLUMN     "checkDate" TIMESTAMP(3),
ADD COLUMN     "periodEnd" TIMESTAMP(3),
ADD COLUMN     "periodStart" TIMESTAMP(3);
