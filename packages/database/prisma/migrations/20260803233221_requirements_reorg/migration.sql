-- CreateEnum
CREATE TYPE "RequirementPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- DropForeignKey
ALTER TABLE "candidates" DROP CONSTRAINT "candidates_jobPostingId_fkey";

-- DropIndex
DROP INDEX "candidates_jobPostingId_stage_idx";

-- AlterTable
ALTER TABLE "candidates" ADD COLUMN     "requirementId" TEXT,
ALTER COLUMN "jobPostingId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "clients" ADD COLUMN     "billingAddress" TEXT,
ADD COLUMN     "endClient" TEXT,
ADD COLUMN     "hiringManager" TEXT;

-- AlterTable
ALTER TABLE "requirements" ADD COLUMN     "employmentType" "EmploymentType" NOT NULL DEFAULT 'FULL_TIME',
ADD COLUMN     "endClient" TEXT,
ADD COLUMN     "priority" "RequirementPriority" NOT NULL DEFAULT 'MEDIUM',
ADD COLUMN     "recruiterId" TEXT;

-- AlterTable
ALTER TABLE "vendors" ADD COLUMN     "agreementEnd" TIMESTAMP(3),
ADD COLUMN     "agreementStart" TIMESTAMP(3),
ADD COLUMN     "preferredTechnologies" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "vendorType" TEXT;

-- CreateIndex
CREATE INDEX "candidates_requirementId_stage_idx" ON "candidates"("requirementId", "stage");

-- CreateIndex
CREATE INDEX "candidates_jobPostingId_idx" ON "candidates"("jobPostingId");

-- AddForeignKey
ALTER TABLE "candidates" ADD CONSTRAINT "candidates_jobPostingId_fkey" FOREIGN KEY ("jobPostingId") REFERENCES "job_postings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "candidates" ADD CONSTRAINT "candidates_requirementId_fkey" FOREIGN KEY ("requirementId") REFERENCES "requirements"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "requirements" ADD CONSTRAINT "requirements_recruiterId_fkey" FOREIGN KEY ("recruiterId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;
