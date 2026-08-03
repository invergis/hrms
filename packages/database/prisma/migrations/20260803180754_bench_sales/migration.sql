-- CreateEnum
CREATE TYPE "PartnerStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'BLACKLISTED');

-- CreateEnum
CREATE TYPE "RequirementStatus" AS ENUM ('OPEN', 'SUBMITTED', 'ON_HOLD', 'FILLED', 'CLOSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "MarketingStatus" AS ENUM ('ACTIVE', 'HOLD', 'MARKETING', 'SUBMITTED', 'INTERVIEW', 'OFFERED', 'PLACED', 'INACTIVE');

-- CreateEnum
CREATE TYPE "PayType" AS ENUM ('W2', 'C2C', 'T1099');

-- CreateEnum
CREATE TYPE "WorkModePreference" AS ENUM ('REMOTE', 'HYBRID', 'ONSITE', 'ANY');

-- CreateEnum
CREATE TYPE "SubmissionStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'VENDOR_REVIEW', 'UNDER_REVIEW', 'SHORTLISTED', 'CLIENT_REVIEW', 'INTERVIEW_SCHEDULED', 'INTERVIEW_COMPLETED', 'SELECTED', 'OFFER_RECEIVED', 'OFFER_ACCEPTED', 'PLACED', 'ON_HOLD', 'REJECTED', 'CLOSED');

-- CreateEnum
CREATE TYPE "InterviewResult" AS ENUM ('PENDING', 'SELECTED', 'REJECTED', 'HOLD', 'NEXT_ROUND');

-- CreateEnum
CREATE TYPE "InterviewType" AS ENUM ('PHONE', 'VIDEO', 'IN_PERSON', 'TECHNICAL', 'HR', 'CLIENT');

-- AlterEnum
ALTER TYPE "AppModule" ADD VALUE 'BENCH_SALES';

-- CreateTable
CREATE TABLE "vendors" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "vendorCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contactName" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "website" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "country" TEXT DEFAULT 'USA',
    "taxId" TEXT,
    "paymentTerms" TEXT DEFAULT 'Net 30',
    "isPrimeVendor" BOOLEAN NOT NULL DEFAULT false,
    "status" "PartnerStatus" NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clients" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "clientCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "industry" TEXT,
    "contactName" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "website" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "country" TEXT DEFAULT 'USA',
    "status" "PartnerStatus" NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "requirements" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "requirementCode" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "clientId" TEXT,
    "vendorId" TEXT,
    "location" TEXT,
    "workMode" TEXT,
    "duration" TEXT,
    "positions" INTEGER NOT NULL DEFAULT 1,
    "primarySkill" TEXT,
    "skills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "experienceYears" DECIMAL(4,1),
    "maxBillRate" DECIMAL(10,2),
    "visaRestrictions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "description" TEXT,
    "receivedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closingDate" TIMESTAMP(3),
    "status" "RequirementStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "requirements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consultants" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "consultantCode" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "initials" TEXT NOT NULL,
    "dob" TIMESTAMP(3),
    "gender" TEXT,
    "email" TEXT,
    "mobile" TEXT,
    "alternatePhone" TEXT,
    "linkedinUrl" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "zipCode" TEXT,
    "preferredLocations" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "willingToRelocate" BOOLEAN NOT NULL DEFAULT false,
    "workModePreference" "WorkModePreference" NOT NULL DEFAULT 'ANY',
    "employmentStatus" TEXT,
    "benchSince" TIMESTAMP(3),
    "availableFrom" TIMESTAMP(3),
    "recruiterId" TEXT,
    "accountManagerId" TEXT,
    "currentEmployer" TEXT,
    "currentClientId" TEXT,
    "currentVendorId" TEXT,
    "currentProject" TEXT,
    "projectEndDate" TIMESTAMP(3),
    "lastWorkingDate" TIMESTAMP(3),
    "employmentNotes" TEXT,
    "visaType" TEXT,
    "visaNumber" TEXT,
    "visaExpiry" TIMESTAMP(3),
    "passportNumber" TEXT,
    "passportExpiry" TIMESTAMP(3),
    "i94Expiry" TIMESTAMP(3),
    "eadExpiry" TIMESTAMP(3),
    "optExpiry" TIMESTAMP(3),
    "stemOptExpiry" TIMESTAMP(3),
    "h1bValidity" TIMESTAMP(3),
    "priorityDate" TIMESTAMP(3),
    "workAuthorization" TEXT,
    "sponsorshipRequired" BOOLEAN NOT NULL DEFAULT false,
    "primarySkill" TEXT,
    "secondarySkills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "technologyStack" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "skillMatrix" JSONB,
    "totalExperience" DECIMAL(4,1),
    "usExperience" DECIMAL(4,1),
    "domainExperience" TEXT,
    "education" TEXT,
    "preferredRoles" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "currentRate" DECIMAL(10,2),
    "expectedRate" DECIMAL(10,2),
    "minimumRate" DECIMAL(10,2),
    "payType" "PayType",
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "billRate" DECIMAL(10,2),
    "payRate" DECIMAL(10,2),
    "margin" DECIMAL(10,2),
    "marketingStatus" "MarketingStatus" NOT NULL DEFAULT 'ACTIVE',
    "resumeUpdatedAt" TIMESTAMP(3),
    "employeeId" TEXT,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "consultants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consultant_documents" (
    "id" TEXT NOT NULL,
    "consultantId" TEXT NOT NULL,
    "docType" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "s3Key" TEXT NOT NULL,
    "sizeBytes" INTEGER,
    "uploadedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consultant_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consultant_activities" (
    "id" TEXT NOT NULL,
    "consultantId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "details" TEXT,
    "actorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consultant_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "submissions" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "submissionCode" TEXT NOT NULL,
    "submissionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "consultantId" TEXT NOT NULL,
    "requirementId" TEXT,
    "clientId" TEXT,
    "vendorId" TEXT,
    "primeVendorId" TEXT,
    "recruiterId" TEXT,
    "submittedRate" DECIMAL(10,2),
    "billRate" DECIMAL(10,2),
    "payRate" DECIMAL(10,2),
    "margin" DECIMAL(10,2),
    "submissionEmail" TEXT,
    "notes" TEXT,
    "followUpDate" TIMESTAMP(3),
    "status" "SubmissionStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "submission_status_events" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "fromStatus" "SubmissionStatus",
    "toStatus" "SubmissionStatus" NOT NULL,
    "note" TEXT,
    "actorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "submission_status_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "submission_attachments" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "s3Key" TEXT NOT NULL,
    "sizeBytes" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "submission_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "interviews" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "interviewCode" TEXT NOT NULL,
    "consultantId" TEXT NOT NULL,
    "submissionId" TEXT,
    "requirementId" TEXT,
    "vendorId" TEXT,
    "clientId" TEXT,
    "round" INTEGER NOT NULL DEFAULT 1,
    "interviewType" "InterviewType" NOT NULL DEFAULT 'VIDEO',
    "timeZone" TEXT NOT NULL DEFAULT 'America/Los_Angeles',
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "durationMins" INTEGER NOT NULL DEFAULT 60,
    "interviewerName" TEXT,
    "meetingLink" TEXT,
    "feedback" TEXT,
    "result" "InterviewResult" NOT NULL DEFAULT 'PENDING',
    "recruiterNotes" TEXT,
    "nextRoundDate" TIMESTAMP(3),
    "reminderSent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "interviews_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vendors_companyId_status_idx" ON "vendors"("companyId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "vendors_companyId_vendorCode_key" ON "vendors"("companyId", "vendorCode");

-- CreateIndex
CREATE INDEX "clients_companyId_status_idx" ON "clients"("companyId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "clients_companyId_clientCode_key" ON "clients"("companyId", "clientCode");

-- CreateIndex
CREATE INDEX "requirements_companyId_status_idx" ON "requirements"("companyId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "requirements_companyId_requirementCode_key" ON "requirements"("companyId", "requirementCode");

-- CreateIndex
CREATE UNIQUE INDEX "consultants_employeeId_key" ON "consultants"("employeeId");

-- CreateIndex
CREATE INDEX "consultants_companyId_marketingStatus_idx" ON "consultants"("companyId", "marketingStatus");

-- CreateIndex
CREATE INDEX "consultants_companyId_visaExpiry_idx" ON "consultants"("companyId", "visaExpiry");

-- CreateIndex
CREATE UNIQUE INDEX "consultants_companyId_consultantCode_key" ON "consultants"("companyId", "consultantCode");

-- CreateIndex
CREATE INDEX "consultant_documents_consultantId_idx" ON "consultant_documents"("consultantId");

-- CreateIndex
CREATE INDEX "consultant_activities_consultantId_createdAt_idx" ON "consultant_activities"("consultantId", "createdAt");

-- CreateIndex
CREATE INDEX "submissions_companyId_status_idx" ON "submissions"("companyId", "status");

-- CreateIndex
CREATE INDEX "submissions_consultantId_idx" ON "submissions"("consultantId");

-- CreateIndex
CREATE UNIQUE INDEX "submissions_companyId_submissionCode_key" ON "submissions"("companyId", "submissionCode");

-- CreateIndex
CREATE INDEX "submission_status_events_submissionId_createdAt_idx" ON "submission_status_events"("submissionId", "createdAt");

-- CreateIndex
CREATE INDEX "submission_attachments_submissionId_idx" ON "submission_attachments"("submissionId");

-- CreateIndex
CREATE INDEX "interviews_companyId_scheduledAt_idx" ON "interviews"("companyId", "scheduledAt");

-- CreateIndex
CREATE INDEX "interviews_consultantId_idx" ON "interviews"("consultantId");

-- CreateIndex
CREATE UNIQUE INDEX "interviews_companyId_interviewCode_key" ON "interviews"("companyId", "interviewCode");

-- AddForeignKey
ALTER TABLE "vendors" ADD CONSTRAINT "vendors_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clients" ADD CONSTRAINT "clients_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "requirements" ADD CONSTRAINT "requirements_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "requirements" ADD CONSTRAINT "requirements_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "requirements" ADD CONSTRAINT "requirements_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "vendors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consultants" ADD CONSTRAINT "consultants_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consultants" ADD CONSTRAINT "consultants_recruiterId_fkey" FOREIGN KEY ("recruiterId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consultants" ADD CONSTRAINT "consultants_accountManagerId_fkey" FOREIGN KEY ("accountManagerId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consultants" ADD CONSTRAINT "consultants_currentClientId_fkey" FOREIGN KEY ("currentClientId") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consultants" ADD CONSTRAINT "consultants_currentVendorId_fkey" FOREIGN KEY ("currentVendorId") REFERENCES "vendors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consultants" ADD CONSTRAINT "consultants_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consultant_documents" ADD CONSTRAINT "consultant_documents_consultantId_fkey" FOREIGN KEY ("consultantId") REFERENCES "consultants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consultant_activities" ADD CONSTRAINT "consultant_activities_consultantId_fkey" FOREIGN KEY ("consultantId") REFERENCES "consultants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_consultantId_fkey" FOREIGN KEY ("consultantId") REFERENCES "consultants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_requirementId_fkey" FOREIGN KEY ("requirementId") REFERENCES "requirements"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "vendors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_primeVendorId_fkey" FOREIGN KEY ("primeVendorId") REFERENCES "vendors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_recruiterId_fkey" FOREIGN KEY ("recruiterId") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission_status_events" ADD CONSTRAINT "submission_status_events_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission_attachments" ADD CONSTRAINT "submission_attachments_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interviews" ADD CONSTRAINT "interviews_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interviews" ADD CONSTRAINT "interviews_consultantId_fkey" FOREIGN KEY ("consultantId") REFERENCES "consultants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interviews" ADD CONSTRAINT "interviews_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "submissions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interviews" ADD CONSTRAINT "interviews_requirementId_fkey" FOREIGN KEY ("requirementId") REFERENCES "requirements"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interviews" ADD CONSTRAINT "interviews_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "vendors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interviews" ADD CONSTRAINT "interviews_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE SET NULL ON UPDATE CASCADE;
