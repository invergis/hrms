/*
  Warnings:

  - You are about to drop the column `clientId` on the `interviews` table. All the data in the column will be lost.
  - You are about to drop the column `vendorId` on the `interviews` table. All the data in the column will be lost.
  - You are about to drop the column `clientId` on the `requirements` table. All the data in the column will be lost.
  - You are about to drop the column `clientId` on the `submissions` table. All the data in the column will be lost.
  - You are about to drop the column `primeVendorId` on the `submissions` table. All the data in the column will be lost.
  - You are about to drop the column `vendorId` on the `submissions` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "interviews" DROP CONSTRAINT "interviews_clientId_fkey";

-- DropForeignKey
ALTER TABLE "interviews" DROP CONSTRAINT "interviews_vendorId_fkey";

-- DropForeignKey
ALTER TABLE "requirements" DROP CONSTRAINT "requirements_clientId_fkey";

-- DropForeignKey
ALTER TABLE "submissions" DROP CONSTRAINT "submissions_clientId_fkey";

-- DropForeignKey
ALTER TABLE "submissions" DROP CONSTRAINT "submissions_primeVendorId_fkey";

-- DropForeignKey
ALTER TABLE "submissions" DROP CONSTRAINT "submissions_vendorId_fkey";

-- AlterTable
ALTER TABLE "interviews" DROP COLUMN "clientId",
DROP COLUMN "vendorId",
ADD COLUMN     "clientName" TEXT,
ADD COLUMN     "vendorName" TEXT;

-- AlterTable
ALTER TABLE "requirements" DROP COLUMN "clientId",
ADD COLUMN     "clientName" TEXT;

-- AlterTable
ALTER TABLE "submissions" DROP COLUMN "clientId",
DROP COLUMN "primeVendorId",
DROP COLUMN "vendorId",
ADD COLUMN     "clientName" TEXT,
ADD COLUMN     "vendorName" TEXT;
