-- AlterTable
ALTER TABLE "interviews" ADD COLUMN     "clientName" TEXT,
ADD COLUMN     "vendorName" TEXT;

-- AlterTable
ALTER TABLE "requirements" ADD COLUMN     "clientName" TEXT;

-- AlterTable
ALTER TABLE "submissions" ADD COLUMN     "clientName" TEXT,
ADD COLUMN     "vendorName" TEXT;
