#!/bin/bash
set -e
mkdir -p apps/api/src/bench-sales/dto
mkdir -p 'apps/web/app/(dashboard)/bench-sales/partners' 'apps/web/app/(dashboard)/bench-sales/requirements'

cat > 'packages/database/prisma/schema.prisma' << 'MODEOF'
// ============================================================================
// Invergis HRMS — Prisma schema
//
// Derived directly from the data structures in the original localStorage app:
// employees[], payroll[], expenses[], revenue[], reports[], companySettings,
// payrollSettings, expenseSettings, revenueSettings, emailSettings,
// smsSettings, notificationSettings[], roles[], permissions{}, securitySettings,
// backups[], systemLogs[], auditLogs[].
//
// Array-index foreign keys (e.g. payroll[i].employeeIndex) are replaced with
// real relational foreign keys (employeeId referencing Employee.id).
// ============================================================================

generator client {
  provider = "prisma-client-js"
}Bench Sales
model PayrollSettings {
  id           String  @id @default(cuid())
  companyId    String  @unique
  company      Company @relation(fields: [companyId], references: [id], onDelete: Cascade)
  frequency    String  @default("Monthly")
  payDay       Int     @default(1)
  overtimeRate Decimal @db.Decimal(4, 2) @default(1.5)
  taxRate      Decimal @db.Decimal(5, 2) @default(22)
  currency     String  @default("USD")
  autoApprove  Boolean @default(false)

  @@map("payroll_settings")
}

model ExpenseSettings {
  id         String  @id @default(cuid())
  companyId  String  @unique
  company    Company @relation(fields: [companyId], references: [id], onDelete: Cascade)
  threshold  Decimal @db.Decimal(12, 2) @default(500)
  currency   String  @default("USD")
  receiptRequired Boolean @default(true)
  categories String[] // Travel, Software, Training, Meals, Office Supplies, Equipment, ...

  @@map("expense_settings")
}

model RevenueSettings {
  id            String  @id @default(cuid())
  companyId     String  @unique
  company       Company @relation(fields: [companyId], references: [id], onDelete: Cascade)
  invoicePrefix String  @default("INV")
  paymentTerms  String  @default("Net 30")
  taxRate       Decimal @db.Decimal(5, 2) @default(8.5)
  lateFeeRate   Decimal @db.Decimal(5, 2) @default(1.5)

  @@map("revenue_settings")
}

model EmailSettings {
  id       String  @id @default(cuid())
  companyId String @unique
  company  Company @relation(fields: [companyId], references: [id], onDelete: Cascade)
  host     String
  port     Int     @default(587)
  username String
  // Never store plaintext SMTP credentials — this holds a reference to a secret
  // in a secrets manager (AWS Secrets Manager / SSM Parameter Store), not the value itself.
  passwordSecretRef String
  fromAddress String
  fromName String
  tls      Boolean @default(true)

  @@map("email_settings")
}

model SmsSettings {
  id        String  @id @default(cuid())
  companyId String  @unique
  company   Company @relation(fields: [companyId], references: [id], onDelete: Cascade)
  provider  String  @default("Twilio")
  // Reference to a secret, never the raw API key
  apiKeySecretRef String
  senderId  String
  enabled   Boolean @default(true)

  @@map("sms_settings")
}

model NotificationSetting {
  id          String  @id @default(cuid())
  companyId   String
  company     Company @relation(fields: [companyId], references: [id], onDelete: Cascade)
  key         String // payrollProcessed, expenseSubmitted, expenseApproved, invoiceReceived,
                      // invoiceOverdue, newEmployee, weeklySummary, systemAlerts
  label       String
  description String?
  enabled     Boolean @default(true)

  @@unique([companyId, key])
  @@map("notification_settings")
}

model SecuritySettings {
  id              String  @id @default(cuid())
  companyId       String  @unique
  company         Company @relation(fields: [companyId], references: [id], onDelete: Cascade)
  twoFactorRequired Boolean @default(true)
  minPasswordLength Int    @default(10)
  passwordExpiryDays Int   @default(90)
  sessionTimeoutMinutes Int @default(30)
  maxLoginAttempts Int    @default(5)
  ipAllowList     String[] @default([])

  @@map("security_settings")
}

// ---------------------------------------------------------------------------
// Backups / logs
// ---------------------------------------------------------------------------

enum BackupType {
  AUTOMATIC
  MANUAL
}

model Backup {
  id         String     @id @default(cuid())
  companyId  String
  company    Company    @relation(fields: [companyId], references: [id], onDelete: Cascade)
  backupCode String // e.g. BKP-1042
  type       BackupType @default(AUTOMATIC)
  sizeBytes  BigInt
  s3Key      String
  createdAt  DateTime   @default(now())

  @@map("backups")
}

enum LogLevel {
  INFO
  WARNING
  ERROR
}

model SystemLog {
  id        String   @id @default(cuid())
  companyId String
  company   Company  @relation(fields: [companyId], references: [id], onDelete: Cascade)
  level     LogLevel @default(INFO)
  source    String // Payroll, Backup, Email, Auth, Expenses, Revenue, ...
  message   String
  createdAt DateTime @default(now())

  @@index([companyId, createdAt])
  @@map("system_logs")
}

model AuditLog {
  id        String   @id @default(cuid())
  companyId String
  company   Company  @relation(fields: [companyId], references: [id], onDelete: Cascade)
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  action    String // Created, Updated, Approved, Deleted, Restored, Soft-Deleted, Permanently Deleted, ...
  module    String // Employees, Payroll, Expenses, Revenue, Reports, Settings
  details   String
  ipAddress String?
  createdAt DateTime @default(now())

  @@index([companyId, createdAt])
  @@map("audit_logs")
}

// ---------------------------------------------------------------------------
// Recruitment
//
// Net-new functionality — not present in the original localStorage app.
// Job postings, candidates, and a six-stage application pipeline.
// ---------------------------------------------------------------------------

enum JobStatus {
  DRAFT
  OPEN
  ON_HOLD
  CLOSED
}

model JobPosting {
  id            String         @id @default(cuid())
  companyId     String
  company       Company        @relation(fields: [companyId], references: [id], onDelete: Cascade)
  jobCode       String // e.g. JOB-1001
  title         String
  department    String
  location      String?
  employment    EmploymentType @default(FULL_TIME)
  openings      Int            @default(1)
  salaryMin     Decimal?       @db.Decimal(12, 2)
  salaryMax     Decimal?       @db.Decimal(12, 2)
  description   String?
  requirements  String?
  status        JobStatus      @default(OPEN)
  postedDate    DateTime       @default(now())
  closingDate   DateTime?
  hiringManagerId String?
  hiringManager Employee?      @relation("JobHiringManager", fields: [hiringManagerId], references: [id])

  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @updatedAt

  candidates    Candidate[]

  @@unique([companyId, jobCode])
  @@index([companyId, status])
  @@map("job_postings")
}

enum CandidateStage {
  APPLIED
  SCREENING
  INTERVIEW
  OFFER
  HIRED
  REJECTED
}

model Candidate {
  id            String         @id @default(cuid())
  companyId     String
  company       Company        @relation(fields: [companyId], references: [id], onDelete: Cascade)
  candidateCode String // e.g. CAND-4001
  jobPostingId  String
  jobPosting    JobPosting     @relation(fields: [jobPostingId], references: [id], onDelete: Cascade)

  name          String
  initials      String
  email         String?
  phone         String?
  location      String?
  source        String? // Referral, LinkedIn, Job Board, Careers Page, Agency, Other
  currentTitle  String?
  currentEmployer String?
  yearsExperience Decimal?     @db.Decimal(4, 1)
  expectedSalary  Decimal?     @db.Decimal(12, 2)
  currentSalary   Decimal?     @db.Decimal(12, 2)
  noticePeriod  String?
  resumeS3Key   String? // AWS S3 object key for the uploaded resume
  resumeFileName String?
  linkedinUrl   String?
  portfolioUrl  String?
  notes         String?

  // ATS profile fields
  skills        String[]       @default([])
  tags          String[]       @default([])
  visaStatus    String? // e.g. Citizen, Green Card, H-1B, Requires sponsorship
  workAuthorized Boolean?      // authorized to work without sponsorship
  recruiterId   String?
  recruiter     Employee?      @relation("CandidateRecruiter", fields: [recruiterId], references: [id])

  stage         CandidateStage @default(APPLIED)
  rating        Int? // 1-5 quick rating
  rejectedReason String?
  appliedDate   DateTime       @default(now())
  stageUpdatedAt DateTime      @default(now())

  // Set when the candidate is hired and converted into an employee record.
  hiredEmployeeId String?      @unique
  hiredEmployee Employee?      @relation("CandidateHired", fields: [hiredEmployeeId], references: [id])

  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @updatedAt

  stageHistory  CandidateStageEvent[]
  education     CandidateEducation[]
  experience    CandidateExperience[]
  certifications CandidateCertification[]
  tasks         RecruiterTask[]

  @@unique([companyId, candidateCode])
  @@index([jobPostingId, stage])
  @@map("candidates")
}

/// Audit trail of pipeline movements, so time-in-stage can be reported on.
model CandidateStageEvent {
  id          String         @id @default(cuid())
  candidateId String
  candidate   Candidate      @relation(fields: [candidateId], references: [id], onDelete: Cascade)
  fromStage   CandidateStage?
  toStage     CandidateStage
  note        String?
  movedById   String?
  createdAt   DateTime       @default(now())

  @@index([candidateId, createdAt])
  @@map("candidate_stage_events")
}

// ---------------------------------------------------------------------------
// ATS: candidate education / experience / certifications
// ---------------------------------------------------------------------------

model CandidateEducation {
  id           String    @id @default(cuid())
  candidateId  String
  candidate    Candidate @relation(fields: [candidateId], references: [id], onDelete: Cascade)
  institution  String
  degree       String?
  fieldOfStudy String?
  startYear    Int?
  endYear      Int?
  grade        String?

  @@index([candidateId])
  @@map("candidate_education")
}

model CandidateExperience {
  id          String    @id @default(cuid())
  candidateId String
  candidate   Candidate @relation(fields: [candidateId], references: [id], onDelete: Cascade)
  company     String
  title       String
  location    String?
  startDate   DateTime?
  endDate     DateTime? // null = current role
  isCurrent   Boolean   @default(false)
  description String?

  @@index([candidateId])
  @@map("candidate_experience")
}

model CandidateCertification {
  id          String    @id @default(cuid())
  candidateId String
  candidate   Candidate @relation(fields: [candidateId], references: [id], onDelete: Cascade)
  name        String
  issuer      String?
  issuedDate  DateTime?
  expiryDate  DateTime?
  credentialId String?
  credentialUrl String?

  @@index([candidateId])
  @@map("candidate_certifications")
}

// ---------------------------------------------------------------------------
// Recruiter tasks — follow-ups, reminders, calls, emails, interview reminders
// ---------------------------------------------------------------------------

enum TaskType {
  FOLLOW_UP
  CALL
  EMAIL
  INTERVIEW_REMINDER
  REMINDER
  OTHER
}

enum TaskPriority {
  LOW
  MEDIUM
  HIGH
}

enum TaskStatus {
  OPEN
  DONE
  CANCELLED
}

model RecruiterTask {
  id          String       @id @default(cuid())
  companyId   String
  company     Company      @relation(fields: [companyId], references: [id], onDelete: Cascade)
  title       String
  type        TaskType     @default(FOLLOW_UP)
  priority    TaskPriority @default(MEDIUM)
  status      TaskStatus   @default(OPEN)
  dueDate     DateTime?
  notes       String?

  candidateId String?
  candidate   Candidate?   @relation(fields: [candidateId], references: [id], onDelete: SetNull)
  assigneeId  String?
  assignee    Employee?    @relation("TaskAssignee", fields: [assigneeId], references: [id])

  completedAt DateTime?
  createdById String?
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt

  @@index([companyId, status, dueDate])
  @@map("recruiter_tasks")
}

// ===========================================================================
// BENCH SALES MODULE
//
// Net-new. Consultants are modeled separately from Employee because a bench
// consultant carries ~60 fields (visa dates, bill/pay rates, marketing status,
// bench aging) that are meaningless for regular staff. When a consultant is
// placed and converted to staff, `employeeId` links the two records.
//
// Vendor / Client / Requirement are first-class models here rather than the
// free-text strings used on expense and revenue records, because submissions,
// interviews, and the vendor/client performance reports all need real
// relations to aggregate against.
// ===========================================================================

// --------------------------- Vendors & Clients ---------------------------

enum PartnerStatus {
  ACTIVE
  INACTIVE
  BLACKLISTED
}

model Vendor {
  id            String        @id @default(cuid())
  companyId     String
  company       Company       @relation(fields: [companyId], references: [id], onDelete: Cascade)
  vendorCode    String // e.g. VEN-1001
  name          String
  contactName   String?
  email         String?
  phone         String?
  website       String?
  address       String?
  city          String?
  state         String?
  country       String?       @default("USA")
  taxId         String?
  paymentTerms  String?       @default("Net 30")
  isPrimeVendor Boolean       @default(false)
  status        PartnerStatus @default(ACTIVE)
  notes         String?

  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt

  requirements       Requirement[]
  submissions        Submission[]  @relation("SubmissionVendor")
  primeSubmissions   Submission[]  @relation("SubmissionPrimeVendor")
  interviews         Interview[]
  consultantsCurrent Consultant[]  @relation("ConsultantCurrentVendor")

  @@unique([companyId, vendorCode])
  @@index([companyId, status])
  @@map("vendors")
}

model Client {
  id           String        @id @default(cuid())
  companyId    String
  company      Company       @relation(fields: [companyId], references: [id], onDelete: Cascade)
  clientCode   String // e.g. CLI-1001
  name         String
  industry     String?
  contactName  String?
  email        String?
  phone        String?
  website      String?
  address      String?
  city         String?
  state        String?
  country      String?       @default("USA")
  status       PartnerStatus @default(ACTIVE)
  notes        String?

  createdAt    DateTime      @default(now())
  updatedAt    DateTime      @updatedAt

  requirements       Requirement[]
  submissions        Submission[]
  interviews         Interview[]
  consultantsCurrent Consultant[]  @relation("ConsultantCurrentClient")

  @@unique([companyId, clientCode])
  @@index([companyId, status])
  @@map("clients")
}

// ------------------------------ Requirements ------------------------------

enum RequirementStatus {
  OPEN
  SUBMITTED
  ON_HOLD
  FILLED
  CLOSED
  CANCELLED
}

model Requirement {
  id              String            @id @default(cuid())
  companyId       String
  company         Company           @relation(fields: [companyId], references: [id], onDelete: Cascade)
  requirementCode String // e.g. REQ-1001
  title           String
  clientId        String?
  client          Client?           @relation(fields: [clientId], references: [id])
  vendorId        String?
  vendor          Vendor?           @relation(fields: [vendorId], references: [id])
  location        String?
  workMode        String? // Remote / Hybrid / Onsite
  duration        String?
  positions       Int               @default(1)
  primarySkill    String?
  skills          String[]          @default([])
  experienceYears Decimal?          @db.Decimal(4, 1)
  maxBillRate     Decimal?          @db.Decimal(10, 2)
  visaRestrictions String[]         @default([])
  description     String?
  receivedDate    DateTime          @default(now())
  closingDate     DateTime?
  status          RequirementStatus @default(OPEN)

  createdAt       DateTime          @default(now())
  updatedAt       DateTime          @updatedAt

  submissions     Submission[]
  interviews      Interview[]

  @@unique([companyId, requirementCode])
  @@index([companyId, status])
  @@map("requirements")
}

// ------------------------------- Consultants -------------------------------

enum MarketingStatus {
  ACTIVE
  HOLD
  MARKETING
  SUBMITTED
  INTERVIEW
  OFFERED
  PLACED
  INACTIVE
}

enum PayType {
  W2
  C2C
  T1099
}

enum WorkModePreference {
  REMOTE
  HYBRID
  ONSITE
  ANY
}

model Consultant {
  id              String    @id @default(cuid())
  companyId       String
  company         Company   @relation(fields: [companyId], references: [id], onDelete: Cascade)
  consultantCode  String // e.g. CON-1001, auto-generated

  // --- Basic information ---
  firstName       String
  lastName        String
  initials        String
  dob             DateTime?
  gender          String?
  email           String?
  mobile          String?
  alternatePhone  String?
  linkedinUrl     String?
  address         String?
  city            String?
  state           String?
  zipCode         String?
  preferredLocations String[]           @default([])
  willingToRelocate  Boolean            @default(false)
  workModePreference WorkModePreference @default(ANY)

  // --- Employment information ---
  employmentStatus String?
  benchSince      DateTime?
  availableFrom   DateTime?
  recruiterId     String?
  recruiter       Employee? @relation("ConsultantRecruiter", fields: [recruiterId], references: [id])
  accountManagerId String?
  accountManager  Employee? @relation("ConsultantAccountManager", fields: [accountManagerId], references: [id])
  currentEmployer String?
  currentClientId String?
  currentClient   Client?   @relation("ConsultantCurrentClient", fields: [currentClientId], references: [id])
  currentVendorId String?
  currentVendor   Vendor?   @relation("ConsultantCurrentVendor", fields: [currentVendorId], references: [id])
  currentProject  String?
  projectEndDate  DateTime?
  lastWorkingDate DateTime?
  employmentNotes String?

  // --- Visa & immigration ---
  // Expiry dates drive the Visa Expiry report and dashboard alerts.
  visaType        String?
  visaNumber      String?
  visaExpiry      DateTime?
  passportNumber  String?
  passportExpiry  DateTime?
  i94Expiry       DateTime?
  eadExpiry       DateTime?
  optExpiry       DateTime?
  stemOptExpiry   DateTime?
  h1bValidity     DateTime?
  priorityDate    DateTime?
  workAuthorization String?
  sponsorshipRequired Boolean @default(false)

  // --- Technical profile ---
  primarySkill    String?
  secondarySkills String[]  @default([])
  technologyStack String[]  @default([])
  skillMatrix     Json? // [{ skill, level, years }]
  totalExperience Decimal?  @db.Decimal(4, 1)
  usExperience    Decimal?  @db.Decimal(4, 1)
  domainExperience String?
  education       String?
  preferredRoles  String[]  @default([])

  // --- Rate information ---
  currentRate     Decimal?  @db.Decimal(10, 2)
  expectedRate    Decimal?  @db.Decimal(10, 2)
  minimumRate     Decimal?  @db.Decimal(10, 2)
  payType         PayType?
  currency        String    @default("USD")
  billRate        Decimal?  @db.Decimal(10, 2)
  payRate         Decimal?  @db.Decimal(10, 2)
  // Persisted rather than derived so historical margin survives rate changes.
  margin          Decimal?  @db.Decimal(10, 2)

  // --- Marketing ---
  marketingStatus MarketingStatus @default(ACTIVE)
  resumeUpdatedAt DateTime?

  // Links to a staff record if this consultant is converted to an employee.
  employeeId      String?   @unique
  employee        Employee? @relation("ConsultantEmployee", fields: [employeeId], references: [id])

  isArchived      Boolean   @default(false)
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  documents       ConsultantDocument[]
  activities      ConsultantActivity[]
  submissions     Submission[]
  interviews      Interview[]

  @@unique([companyId, consultantCode])
  @@index([companyId, marketingStatus])
  @@index([companyId, visaExpiry])
  @@map("consultants")
}

model ConsultantDocument {
  id           String     @id @default(cuid())
  consultantId String
  consultant   Consultant @relation(fields: [consultantId], references: [id], onDelete: Cascade)
  docType      String // Resume, Visa, Passport, I-94, EAD, Certification, Other
  fileName     String
  s3Key        String
  sizeBytes    Int?
  uploadedById String?
  createdAt    DateTime   @default(now())

  @@index([consultantId])
  @@map("consultant_documents")
}

/// Append-only activity trail per consultant — powers "Activity History".
model ConsultantActivity {
  id           String     @id @default(cuid())
  consultantId String
  consultant   Consultant @relation(fields: [consultantId], references: [id], onDelete: Cascade)
  action       String // Created, Updated, Status changed, Submitted, Document uploaded...
  details      String?
  actorId      String?
  createdAt    DateTime   @default(now())

  @@index([consultantId, createdAt])
  @@map("consultant_activities")
}

// ------------------------------ Submissions ------------------------------

enum SubmissionStatus {
  DRAFT
  SUBMITTED
  VENDOR_REVIEW
  UNDER_REVIEW
  SHORTLISTED
  CLIENT_REVIEW
  INTERVIEW_SCHEDULED
  INTERVIEW_COMPLETED
  SELECTED
  OFFER_RECEIVED
  OFFER_ACCEPTED
  PLACED
  ON_HOLD
  REJECTED
  CLOSED
}

model Submission {
  id             String           @id @default(cuid())
  companyId      String
  company        Company          @relation(fields: [companyId], references: [id], onDelete: Cascade)
  submissionCode String // e.g. SUB-1001
  submissionDate DateTime         @default(now())

  consultantId   String
  consultant     Consultant       @relation(fields: [consultantId], references: [id], onDelete: Cascade)
  requirementId  String?
  requirement    Requirement?     @relation(fields: [requirementId], references: [id])
  clientId       String?
  client         Client?          @relation(fields: [clientId], references: [id])
  vendorId       String?
  vendor         Vendor?          @relation("SubmissionVendor", fields: [vendorId], references: [id])
  primeVendorId  String?
  primeVendor    Vendor?          @relation("SubmissionPrimeVendor", fields: [primeVendorId], references: [id])
  recruiterId    String?
  recruiter      Employee?        @relation("SubmissionRecruiter", fields: [recruiterId], references: [id])

  submittedRate  Decimal?         @db.Decimal(10, 2)
  billRate       Decimal?         @db.Decimal(10, 2)
  payRate        Decimal?         @db.Decimal(10, 2)
  margin         Decimal?         @db.Decimal(10, 2)

  submissionEmail String?
  notes           String?
  followUpDate    DateTime?
  status          SubmissionStatus @default(DRAFT)

  createdAt       DateTime         @default(now())
  updatedAt       DateTime         @updatedAt

  statusHistory   SubmissionStatusEvent[]
  attachments     SubmissionAttachment[]
  interviews      Interview[]

  @@unique([companyId, submissionCode])
  @@index([companyId, status])
  @@index([consultantId])
  @@map("submissions")
}

/// Status transitions, so the submission timeline and conversion-rate reports
/// can be computed from real history rather than guessed.
model SubmissionStatusEvent {
  id           String            @id @default(cuid())
  submissionId String
  submission   Submission        @relation(fields: [submissionId], references: [id], onDelete: Cascade)
  fromStatus   SubmissionStatus?
  toStatus     SubmissionStatus
  note         String?
  actorId      String?
  createdAt    DateTime          @default(now())

  @@index([submissionId, createdAt])
  @@map("submission_status_events")
}

model SubmissionAttachment {
  id           String     @id @default(cuid())
  submissionId String
  submission   Submission @relation(fields: [submissionId], references: [id], onDelete: Cascade)
  fileName     String
  s3Key        String
  sizeBytes    Int?
  createdAt    DateTime   @default(now())

  @@index([submissionId])
  @@map("submission_attachments")
}

// ------------------------------- Interviews -------------------------------

enum InterviewResult {
  PENDING
  SELECTED
  REJECTED
  HOLD
  NEXT_ROUND
}

enum InterviewType {
  PHONE
  VIDEO
  IN_PERSON
  TECHNICAL
  HR
  CLIENT
}

model Interview {
  id             String          @id @default(cuid())
  companyId      String
  company        Company         @relation(fields: [companyId], references: [id], onDelete: Cascade)
  interviewCode  String // e.g. INT-1001

  consultantId   String
  consultant     Consultant      @relation(fields: [consultantId], references: [id], onDelete: Cascade)
  submissionId   String?
  submission     Submission?     @relation(fields: [submissionId], references: [id])
  requirementId  String?
  requirement    Requirement?    @relation(fields: [requirementId], references: [id])
  vendorId       String?
  vendor         Vendor?         @relation(fields: [vendorId], references: [id])
  clientId       String?
  client         Client?         @relation(fields: [clientId], references: [id])

  round          Int             @default(1)
  interviewType  InterviewType   @default(VIDEO)
  timeZone       String          @default("America/Los_Angeles")
  scheduledAt    DateTime
  durationMins   Int             @default(60)
  interviewerName String?
  meetingLink    String?

  feedback       String?
  result         InterviewResult @default(PENDING)
  recruiterNotes String?
  nextRoundDate  DateTime?
  reminderSent   Boolean         @default(false)

  createdAt      DateTime        @default(now())
  updatedAt      DateTime        @updatedAt

  @@unique([companyId, interviewCode])
  @@index([companyId, scheduledAt])
  @@index([consultantId])
  @@map("interviews")
}
MODEOF

cat > 'packages/database/prisma/seed.ts' << 'MODEOF'
/**
 * Seeds the database with the exact demo data that shipped in the original
 * localStorage app, so the migrated app looks identical on first run.
 *
 * Run with: pnpm db:seed
 */
import { PrismaClient, AppModule, DeletionState, PaymentMethod, PayrollStatus, ExpenseApprovalStatus, RevenuePaymentStatus, ReportStatus, BackupType, LogLevel } from "@prisma/client";
import * as bcrypt from "bcrypt";

const prisma = new PrismaClient();

async function main() {
  const company = await prisma.company.create({
    data: {
      name: "Invergis Technologies",
      address: "120 Market Street, San Francisco, CA 94105",
      email: "hello@invergis.com",
      phone: "(415) 555-0100",
      website: "https://invergis.com",
      currency: "USD",
      language: "English",
      timezone: "America/Los_Angeles",
    },
  });

  // ---- Roles + permission matrix (from roles[] / permissions{} in the old app) ----
  const roleDefs = [
    { key: "ROLE-01", name: "Administrator", description: "Full access to all modules and settings" },
    { key: "ROLE-02", name: "HR Manager", description: "Manage employees, payroll, and reports" },
    { key: "ROLE-03", name: "Finance Manager", description: "Manage expenses, revenue, and financial reports" },
    { key: "ROLE-04", name: "Payroll Officer", description: "Process and review payroll runs" },
    { key: "ROLE-05", name: "Employee", description: "View-only access to personal profile" },
    { key: "ROLE-06", name: "Bench Sales Manager", description: "Manage consultants, assign executives, approve submissions" },
    { key: "ROLE-07", name: "Bench Sales Executive", description: "Submit profiles, update status, coordinate interviews" },
    { key: "ROLE-08", name: "Account Manager", description: "Manage clients, vendors, requirements, and placements" },
  ];

  const permissionMatrix: Record<string, Partial<Record<AppModule, boolean>>> = {
    "ROLE-01": { DASHBOARD: true, EMPLOYEES: true, PAYROLL: true, EXPENSES: true, REVENUE: true, REPORTS: true, SETTINGS: true, BENCH_SALES: true },
    "ROLE-02": { DASHBOARD: true, EMPLOYEES: true, PAYROLL: true, EXPENSES: false, REVENUE: false, REPORTS: true, SETTINGS: false, BENCH_SALES: false },
    "ROLE-03": { DASHBOARD: true, EMPLOYEES: false, PAYROLL: false, EXPENSES: true, REVENUE: true, REPORTS: true, SETTINGS: false, BENCH_SALES: true },
    "ROLE-04": { DASHBOARD: true, EMPLOYEES: false, PAYROLL: true, EXPENSES: false, REVENUE: false, REPORTS: false, SETTINGS: false, BENCH_SALES: false },
    "ROLE-05": { DASHBOARD: true, EMPLOYEES: false, PAYROLL: false, EXPENSES: false, REVENUE: false, REPORTS: false, SETTINGS: false, BENCH_SALES: false },
    // Bench sales roles
    "ROLE-06": { DASHBOARD: true, EMPLOYEES: true, PAYROLL: false, EXPENSES: false, REVENUE: true, REPORTS: true, SETTINGS: false, BENCH_SALES: true },
    "ROLE-07": { DASHBOARD: true, EMPLOYEES: false, PAYROLL: false, EXPENSES: false, REVENUE: false, REPORTS: true, SETTINGS: false, BENCH_SALES: true },
    "ROLE-08": { DASHBOARD: true, EMPLOYEES: false, PAYROLL: false, EXPENSES: false, REVENUE: true, REPORTS: true, SETTINGS: false, BENCH_SALES: true },
  };

  const roleIdByKey: Record<string, string> = {};
  for (const r of roleDefs) {
    const role = await prisma.role.create({
      data: { companyId: company.id, name: r.name, description: r.description },
    });
    roleIdByKey[r.key] = role.id;
    const perms = permissionMatrix[r.key];
    await prisma.rolePermission.createMany({
      data: Object.entries(perms).map(([module, allowed]) => ({
        roleId: role.id,
        module: module as AppModule,
        canView: !!allowed,
        canEdit: !!allowed && r.key !== "ROLE-05",
        canDelete: r.key === "ROLE-01",
      })),
    });
  }

  // ---- Employees (employees[] in the old app) ----
  const employeeSeed = [
    { name: "Sonika Gupta", initials: "SG", dept: "Engineering", title: "Software Engineer", employment: "FULL_TIME", email: "sonika.gupta@invergis.com", phone: "(415) 555-0142", startDate: "2023-03-13", status: "ACTIVE", salary: 16138, visa: "Not required" },
    { name: "Marcus Hill", initials: "MH", dept: "Operations", title: "Operations Manager", employment: "FULL_TIME", email: "marcus.hill@invergis.com", phone: "(415) 555-0180", startDate: "2022-10-17", status: "ACTIVE", salary: 87000, visa: "Not required" },
    { name: "Ava Rodriguez", initials: "AR", dept: "Engineering", title: "Senior Developer", employment: "FULL_TIME", email: "ava.rodriguez@invergis.com", phone: "(415) 555-0118", startDate: "2021-08-09", status: "ACTIVE", salary: 106320, visa: "Not required" },
    { name: "Jordan Lee", initials: "JL", dept: "Sales", title: "Account Executive", employment: "FULL_TIME", email: "jordan.lee@invergis.com", phone: "(415) 555-0166", startDate: "2023-01-23", status: "ACTIVE", salary: 91200, visa: "Not required" },
    { name: "Priya Shah", initials: "PS", dept: "Finance", title: "Financial Analyst", employment: "FULL_TIME", email: "priya.shah@invergis.com", phone: "(415) 555-0125", startDate: "2024-02-05", status: "ACTIVE", salary: 78960, visa: "Not required" },
    { name: "Daniel Morgan", initials: "DM", dept: "Operations", title: "Delivery Lead", employment: "FULL_TIME", email: "daniel.morgan@invergis.com", phone: "(415) 555-0134", startDate: "2020-06-15", status: "ACTIVE", salary: 147422, visa: "Not required" },
    { name: "Emily Chen", initials: "EC", dept: "Engineering", title: "QA Engineer", employment: "CONTRACT", email: "emily.chen@invergis.com", phone: "(415) 555-0193", startDate: "2025-01-06", status: "INACTIVE", salary: 50400, visa: "H-1B" },
    { name: "Noah Brown", initials: "NB", dept: "Sales", title: "Sales Associate", employment: "PART_TIME", email: "noah.brown@invergis.com", phone: "(415) 555-0171", startDate: "2025-03-03", status: "INACTIVE", salary: 21600, visa: "Not required" },
  ] as const;

  const employees = [];
  for (let i = 0; i < employeeSeed.length; i++) {
    const e = employeeSeed[i];
    const employee = await prisma.employee.create({
      data: {
        companyId: company.id,
        employeeCode: `INV-${String(101 + i).padStart(3, "0")}`,
        name: e.name,
        initials: e.initials,
        gender: i % 2 ? "Male" : "Female",
        dob: new Date(`${1987 + i}-0${(i % 8) + 1}-15`),
        ssn: `XXX-XX-${String(3100 + i).slice(-4)}`, // already masked in source data
        title: e.title,
        department: e.dept,
        employment: e.employment as any,
        email: e.email,
        phone: e.phone,
        address: `${120 + i} Market Street, San Francisco, CA 94105`,
        startDate: new Date(e.startDate),
        status: e.status as any,
        annualSalary: e.salary,
        visa: e.visa,
        emergencyContact: `Emergency contact on file · (415) 555-${String(2100 + i).slice(-4)}`,
      },
    });
    employees.push(employee);
  }

  // ---- Admin user (currentUser = {name:'David Adams', role:'Administrator'}) ----
  const passwordHash = await bcrypt.hash("ChangeMe!123", 12);
  const adminUser = await prisma.user.create({
    data: {
      companyId: company.id,
      name: "David Adams",
      email: "david.adams@invergis.com",
      passwordHash,
      roleId: roleIdByKey["ROLE-01"],
    },
  });

  // ---- Payroll (payroll[] in the old app) ----
  const payrollSeed = [
    { code: "PR-1001", emp: 0, dept: "Engineering", periodStart: "2026-07-01", periodEnd: "2026-07-15", date: "2026-07-16", hours: 80, ot: 2, rate: 26, bonus: 0, commission: 0, allowance: 50, tax: 310, insurance: 90, retirement: 60, other: 0, employer: 180, method: "BANK_TRANSFER", bankRef: "TRX-77120", status: "PAID" },
    { code: "PR-1002", emp: 1, dept: "Operations", periodStart: "2026-07-01", periodEnd: "2026-07-15", date: "2026-07-16", hours: 80, ot: 0, rate: 41.5, bonus: 200, commission: 0, allowance: 0, tax: 520, insurance: 120, retirement: 110, other: 0, employer: 260, method: "BANK_TRANSFER", bankRef: "TRX-77121", status: "PAID" },
    { code: "PR-1003", emp: 2, dept: "Engineering", periodStart: "2026-07-01", periodEnd: "2026-07-15", date: "2026-07-16", hours: 80, ot: 4, rate: 51, bonus: 400, commission: 0, allowance: 0, tax: 690, insurance: 140, retirement: 150, other: 0, employer: 330, method: "BANK_TRANSFER", bankRef: "TRX-77122", status: "PENDING" },
    { code: "PR-1004", emp: 3, dept: "Sales", periodStart: "2026-07-01", periodEnd: "2026-07-15", date: "2026-07-16", hours: 80, ot: 0, rate: 36, bonus: 0, commission: 650, allowance: 0, tax: 480, insurance: 100, retirement: 90, other: 0, employer: 230, method: "CHECK", checkNumber: "10245", status: "PAID" },
    { code: "PR-1005", emp: 4, dept: "Finance", periodStart: "2026-07-01", periodEnd: "2026-07-15", date: "2026-07-16", hours: 80, ot: 0, rate: 33, bonus: 0, commission: 0, allowance: 0, tax: 420, insurance: 95, retirement: 80, other: 0, employer: 200, method: "BANK_TRANSFER", bankRef: "TRX-77124", status: "DRAFT" },
    { code: "PR-1006", emp: 5, dept: "Operations", periodStart: "2026-06-16", periodEnd: "2026-06-30", date: "2026-07-01", hours: 80, ot: 6, rate: 62, bonus: 0, commission: 0, allowance: 0, tax: 980, insurance: 160, retirement: 210, other: 0, employer: 420, method: "BANK_TRANSFER", bankRef: "TRX-76890", status: "PAID" },
  ] as const;

  for (const p of payrollSeed) {
    const gross = p.hours * p.rate + p.ot * p.rate * 1.5;
    const net = gross + p.bonus + p.commission + p.allowance - p.tax - p.insurance - p.retirement - p.other;
    const expense = gross + p.employer;
    await prisma.payrollRecord.create({
      data: {
        payrollCode: p.code,
        employeeId: employees[p.emp].id,
        department: p.dept,
        periodStart: new Date(p.periodStart),
        periodEnd: new Date(p.periodEnd),
        payrollDate: new Date(p.date),
        hours: p.hours,
        overtimeHours: p.ot,
        rate: p.rate,
        bonus: p.bonus,
        commission: p.commission,
        allowance: p.allowance,
        tax: p.tax,
        insurance: p.insurance,
        retirement: p.retirement,
        otherDeductions: p.other,
        employerLiability: p.employer,
        grossPay: gross,
        netPay: net,
        payrollExpense: expense,
        method: p.method as PaymentMethod,
        checkNumber: "checkNumber" in p ? p.checkNumber : null,
        bankRef: "bankRef" in p ? p.bankRef : null,
        status: p.status as PayrollStatus,
      },
    });
  }

  // ---- Expenses (expenses[] in the old app) ----
  const expenseSeed = [
    { code: "EX-5001", emp: 0, dept: "Engineering", cat: "Software", vendor: "GitHub", amount: 180, status: "PAID", method: "COMPANY_CARD", client: "Northwind Retail", project: "Atlas Redesign", date: "2026-06-04", desc: "Annual GitHub Enterprise seat" },
    { code: "EX-5002", emp: 1, dept: "Operations", cat: "Travel", vendor: "Delta Airlines", amount: 640, status: "APPROVED", method: "CREDIT_CARD", client: "Summit Logistics", date: "2026-06-10", desc: "Flight to client site visit" },
    { code: "EX-5003", emp: 2, dept: "Engineering", cat: "Hardware", vendor: "Apple Store", amount: 2100, status: "PAID", method: "COMPANY_CARD", date: "2026-06-18", desc: "Replacement laptop for senior developer" },
    { code: "EX-5004", emp: 3, dept: "Sales", cat: "Meals", vendor: "The Capital Grille", amount: 145, status: "PENDING", method: "CREDIT_CARD", client: "Northwind Retail", date: "2026-07-02", desc: "Client dinner" },
    { code: "EX-5005", emp: 4, dept: "Finance", cat: "Training", vendor: "Coursera", amount: 299, status: "APPROVED", method: "COMPANY_CARD", date: "2026-07-05", desc: "Financial modeling certification course" },
    { code: "EX-5006", emp: 5, dept: "Operations", cat: "Accommodation", vendor: "Marriott", amount: 520, status: "PAID", method: "COMPANY_CARD", client: "Summit Logistics", date: "2026-07-08", desc: "Two-night stay for vendor negotiation" },
    { code: "EX-5007", emp: 6, dept: "Engineering", cat: "Software", vendor: "JetBrains", amount: 249, status: "PENDING", method: "COMPANY_CARD", date: "2026-07-12", desc: "IDE license renewal" },
    { code: "EX-5008", emp: 7, dept: "Sales", cat: "Transportation", vendor: "Uber", amount: 38, status: "APPROVED", method: "CASH", client: "Jordan Lee", date: "2026-07-14", desc: "Client meeting rideshare" },
    { code: "EX-5009", emp: 0, dept: "Engineering", cat: "Recruitment", vendor: "LinkedIn", amount: 400, status: "REJECTED", method: "BANK_TRANSFER", date: "2026-07-16", desc: "Job posting boost for open role" },
    { code: "EX-5010", emp: 2, dept: "Engineering", cat: "Certification", vendor: "AWS Training", amount: 175, status: "PAID", method: "COMPANY_CARD", date: "2026-07-18", desc: "Cloud practitioner exam fee" },
    { code: "EX-5011", emp: 1, dept: "Operations", cat: "Office Supplies", vendor: "Staples", amount: 64, status: "APPROVED", method: "CASH", date: "2026-07-20", desc: "Printer supplies for team" },
    { code: "EX-5012", emp: 4, dept: "Finance", cat: "Utilities", vendor: "Comcast Business", amount: 210, status: "PAID", method: "BANK_TRANSFER", date: "2026-07-22", desc: "Office internet, monthly bill" },
  ] as const;

  for (const x of expenseSeed) {
    await prisma.expenseRecord.create({
      data: {
        expenseCode: x.code,
        employeeId: employees[x.emp].id,
        department: x.dept,
        category: x.cat,
        vendor: x.vendor,
        amount: x.amount,
        currency: "USD",
        description: x.desc,
        approvalStatus: x.status as ExpenseApprovalStatus,
        approvedById: x.status !== "PENDING" ? adminUser.id : null,
        paymentMethod: x.method as PaymentMethod,
        project: "project" in x ? x.project : null,
        client: "client" in x ? x.client : null,
        expenseDate: new Date(x.date),
      },
    });
  }

  // ---- Revenue (revenue[] in the old app) ----
  const revenueSeed = [
    { code: "RV-9001", emp: 2, dept: "Engineering", client: "Northwind Retail", project: "Atlas Redesign", invoiceNumber: "INV-3001", invoiceDate: "2026-06-05", dueDate: "2026-06-20", hours: 80, rate: 95, status: "PAID", receivedDate: "2026-06-18", received: 7600, method: "BANK_TRANSFER", tax: 0, discount: 0 },
    { code: "RV-9002", emp: 3, dept: "Sales", client: "Summit Logistics", project: "Onboarding rollout", invoiceNumber: "INV-3002", invoiceDate: "2026-06-12", dueDate: "2026-06-27", hours: 60, rate: 110, status: "PAID", receivedDate: "2026-06-25", received: 6600, method: "CHEQUE", tax: 0, discount: 0 },
    { code: "RV-9003", emp: 5, dept: "Operations", client: "Harbor & Co", project: "Fleet optimization", invoiceNumber: "INV-3003", invoiceDate: "2026-06-20", dueDate: "2026-07-05", hours: 100, rate: 120, status: "PARTIALLY_PAID", receivedDate: "2026-07-01", received: 6000, method: "BANK_TRANSFER", tax: 300, discount: 0 },
    { code: "RV-9004", emp: 1, dept: "Operations", client: "Bright Path Media", project: "Vendor consolidation", invoiceNumber: "INV-3004", invoiceDate: "2026-07-02", dueDate: "2026-07-17", hours: 70, rate: 105, status: "PENDING", received: 0, method: "BANK_TRANSFER", tax: 0, discount: 100 },
    { code: "RV-9005", emp: 4, dept: "Finance", client: "Northwind Retail", project: "Financial audit", invoiceNumber: "INV-3005", invoiceDate: "2026-07-08", dueDate: "2026-07-23", hours: 50, rate: 130, status: "OVERDUE", received: 0, method: "ONLINE_PAYMENT", tax: 150, discount: 0 },
    { code: "RV-9006", emp: 2, dept: "Engineering", client: "Summit Logistics", project: "Atlas Redesign", invoiceNumber: "INV-3006", invoiceDate: "2026-07-15", dueDate: "2026-07-30", hours: 64, rate: 95, status: "PAID", receivedDate: "2026-07-22", received: 6080, method: "CREDIT_CARD", tax: 0, discount: 0 },
  ] as const;

  for (const r of revenueSeed) {
    const revenueAmount = r.hours * r.rate;
    const netRevenue = revenueAmount - r.discount - r.tax;
    const outstanding = Math.max(0, revenueAmount - r.received);
    await prisma.revenueRecord.create({
      data: {
        revenueCode: r.code,
        employeeId: employees[r.emp].id,
        department: r.dept,
        client: r.client,
        project: r.project,
        invoiceNumber: r.invoiceNumber,
        invoiceDate: new Date(r.invoiceDate),
        dueDate: new Date(r.dueDate),
        hoursWorked: r.hours,
        billingRate: r.rate,
        currency: "USD",
        paymentStatus: r.status as RevenuePaymentStatus,
        receivedDate: "receivedDate" in r ? new Date(r.receivedDate) : null,
        amountReceived: r.received,
        paymentMethod: r.method as PaymentMethod,
        taxAmount: r.tax,
        discount: r.discount,
        revenueAmount,
        netRevenue,
        outstandingAmount: outstanding,
      },
    });
  }

  // ---- Reports (reports[] in the old app) ----
  await prisma.report.createMany({
    data: [
      {
        companyId: company.id,
        reportCode: "RPT-7001",
        name: "July payroll summary",
        type: "Payroll Report",
        generatedById: adminUser.id,
        dateFrom: new Date("2026-07-01"),
        dateTo: new Date("2026-07-31"),
        groupBy: "Department",
        sortBy: "Newest",
        includeCharts: true,
        includeSummary: true,
        includeDetailed: true,
        status: ReportStatus.GENERATED,
      },
      {
        companyId: company.id,
        reportCode: "RPT-7002",
        name: "Q3 client revenue",
        type: "Client Report",
        generatedById: adminUser.id,
        dateFrom: new Date("2026-06-01"),
        dateTo: new Date("2026-07-31"),
        groupBy: "Client",
        sortBy: "Newest",
        includeCharts: true,
        includeSummary: true,
        includeDetailed: false,
        status: ReportStatus.GENERATED,
      },
    ],
  });

  // ---- Settings singletons ----
  await prisma.payrollSettings.create({
    data: { companyId: company.id, frequency: "Monthly", payDay: 1, overtimeRate: 1.5, taxRate: 22, currency: "USD", autoApprove: false },
  });
  await prisma.expenseSettings.create({
    data: { companyId: company.id, threshold: 500, currency: "USD", receiptRequired: true, categories: ["Travel", "Software", "Training", "Meals", "Office Supplies", "Equipment"] },
  });
  await prisma.revenueSettings.create({
    data: { companyId: company.id, invoicePrefix: "INV", paymentTerms: "Net 30", taxRate: 8.5, lateFeeRate: 1.5 },
  });
  await prisma.emailSettings.create({
    data: { companyId: company.id, host: "smtp.invergis.com", port: 587, username: "notifications@invergis.com", passwordSecretRef: "secretsmanager://invergis/smtp-password", fromAddress: "no-reply@invergis.com", fromName: "Invergis Payroll", tls: true },
  });
  await prisma.smsSettings.create({
    data: { companyId: company.id, provider: "Twilio", apiKeySecretRef: "secretsmanager://invergis/twilio-api-key", senderId: "INVERGIS", enabled: true },
  });
  await prisma.securitySettings.create({
    data: { companyId: company.id, twoFactorRequired: true, minPasswordLength: 10, passwordExpiryDays: 90, sessionTimeoutMinutes: 30, maxLoginAttempts: 5, ipAllowList: [] },
  });

  // ---- Notification toggles (notificationSettings[] in the old app) ----
  await prisma.notificationSetting.createMany({
    data: [
      { companyId: company.id, key: "payrollProcessed", label: "Payroll processed", description: "Notify when a payroll run is completed", enabled: true },
      { companyId: company.id, key: "expenseSubmitted", label: "Expense submitted", description: "Notify when an employee submits a new expense", enabled: true },
      { companyId: company.id, key: "expenseApproved", label: "Expense approved or rejected", description: "Notify the submitter of the outcome", enabled: true },
      { companyId: company.id, key: "invoiceReceived", label: "Invoice payment received", description: "Notify when a client payment is recorded", enabled: true },
      { companyId: company.id, key: "invoiceOverdue", label: "Invoice overdue", description: "Notify when an invoice passes its due date", enabled: true },
      { companyId: company.id, key: "newEmployee", label: "New employee added", description: "Notify HR when a new employee is onboarded", enabled: false },
      { companyId: company.id, key: "weeklySummary", label: "Weekly summary email", description: "Send a weekly profitability digest", enabled: true },
      { companyId: company.id, key: "systemAlerts", label: "System alerts", description: "Notify on backup failures and system errors", enabled: true },
    ],
  });

  // ---- Bench Sales reference data ----
  const vendorSeed = [
    { name: "TechBridge Staffing", contact: "Alan Reyes", email: "alan@techbridge.com", phone: "(408) 555-0110", city: "San Jose", state: "CA", prime: true },
    { name: "Nexus IT Partners", contact: "Maria Delgado", email: "maria@nexusit.com", phone: "(972) 555-0134", city: "Dallas", state: "TX", prime: true },
    { name: "Vertex Consulting Group", contact: "Sam Okafor", email: "sam@vertexcg.com", phone: "(312) 555-0177", city: "Chicago", state: "IL", prime: false },
    { name: "BlueRiver Solutions", contact: "Nina Patel", email: "nina@blueriver.com", phone: "(646) 555-0192", city: "New York", state: "NY", prime: false },
  ];
  const vendors = [];
  for (let i = 0; i < vendorSeed.length; i++) {
    const v = vendorSeed[i];
    vendors.push(await prisma.vendor.create({
      data: {
        companyId: company.id,
        vendorCode: `VEN-${1001 + i}`,
        name: v.name, contactName: v.contact, email: v.email, phone: v.phone,
        city: v.city, state: v.state, country: "USA",
        isPrimeVendor: v.prime, paymentTerms: "Net 30", status: "ACTIVE",
      },
    }));
  }

  const clientSeed = [
    { name: "Northwind Retail", industry: "Retail", contact: "Grace Liu", city: "Seattle", state: "WA" },
    { name: "Summit Logistics", industry: "Logistics", contact: "Peter Novak", city: "Atlanta", state: "GA" },
    { name: "Harbor & Co", industry: "Financial Services", contact: "Ruth Bennett", city: "Boston", state: "MA" },
    { name: "Bright Path Media", industry: "Media", contact: "Diego Ramos", city: "Austin", state: "TX" },
  ];
  const clients = [];
  for (let i = 0; i < clientSeed.length; i++) {
    const c = clientSeed[i];
    clients.push(await prisma.client.create({
      data: {
        companyId: company.id,
        clientCode: `CLI-${1001 + i}`,
        name: c.name, industry: c.industry, contactName: c.contact,
        city: c.city, state: c.state, country: "USA", status: "ACTIVE",
      },
    }));
  }

  const reqSeed = [
    { title: "Senior React Developer", client: 0, vendor: 0, location: "Seattle, WA", mode: "Hybrid", skill: "React", skills: ["React", "TypeScript", "Node.js"], exp: 7, rate: 85, positions: 2 },
    { title: "Java Backend Engineer", client: 1, vendor: 1, location: "Remote", mode: "Remote", skill: "Java", skills: ["Java", "Spring Boot", "AWS"], exp: 5, rate: 78, positions: 1 },
    { title: "Data Engineer", client: 2, vendor: 2, location: "Boston, MA", mode: "Onsite", skill: "Python", skills: ["Python", "Spark", "Snowflake"], exp: 6, rate: 92, positions: 1 },
    { title: "DevOps Engineer", client: 3, vendor: 0, location: "Austin, TX", mode: "Hybrid", skill: "Kubernetes", skills: ["Kubernetes", "Terraform", "AWS"], exp: 8, rate: 95, positions: 1 },
  ];
  for (let i = 0; i < reqSeed.length; i++) {
    const r = reqSeed[i];
    await prisma.requirement.create({
      data: {
        companyId: company.id,
        requirementCode: `REQ-${1001 + i}`,
        title: r.title,
        clientId: clients[r.client].id,
        vendorId: vendors[r.vendor].id,
        location: r.location, workMode: r.mode, duration: "12 months",
        positions: r.positions, primarySkill: r.skill, skills: r.skills,
        experienceYears: r.exp, maxBillRate: r.rate,
        visaRestrictions: [], status: "OPEN",
        receivedDate: new Date(Date.now() - (i + 1) * 5 * 24 * 60 * 60 * 1000),
      },
    });
  }

  console.log("Seed complete.");
  console.log(`Admin login: ${adminUser.email} / ChangeMe!123 (change on first login)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
MODEOF

cat > 'apps/api/src/bench-sales/dto/partners.dto.ts' << 'MODEOF'
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsArray, IsBoolean, IsEnum, IsInt, IsNumber, IsOptional, IsString, Min } from "class-validator";
import { PartnerStatus, RequirementStatus } from "@prisma/client";

export class UpsertVendorDto {
  @ApiPropertyOptional() @IsOptional() @IsString() vendorCode?: string;
  @ApiProperty() @IsString() name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() contactName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() email?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() website?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() address?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() city?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() state?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() country?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() taxId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() paymentTerms?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isPrimeVendor?: boolean;
  @ApiProperty({ enum: PartnerStatus }) @IsEnum(PartnerStatus) status!: PartnerStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}

export class UpsertClientDto {
  @ApiPropertyOptional() @IsOptional() @IsString() clientCode?: string;
  @ApiProperty() @IsString() name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() industry?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() contactName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() email?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() website?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() address?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() city?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() state?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() country?: string;
  @ApiProperty({ enum: PartnerStatus }) @IsEnum(PartnerStatus) status!: PartnerStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}

export class UpsertRequirementDto {
  @ApiPropertyOptional() @IsOptional() @IsString() requirementCode?: string;
  @ApiProperty() @IsString() title!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() clientId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() vendorId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() location?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() workMode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() duration?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) positions?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() primarySkill?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) skills?: string[];
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) experienceYears?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) maxBillRate?: number;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsString({ each: true }) visaRestrictions?: string[];
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() receivedDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() closingDate?: string;
  @ApiProperty({ enum: RequirementStatus }) @IsEnum(RequirementStatus) status!: RequirementStatus;
}
MODEOF

cat > 'apps/api/src/bench-sales/partners.service.ts' << 'MODEOF'
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { UpsertVendorDto, UpsertClientDto, UpsertRequirementDto } from "./dto/partners.dto";
import { Prisma } from "@prisma/client";

/** Vendors, clients, and requirements — the reference data that submissions
 *  and interviews hang off. Kept in one service since they share the same
 *  shape of CRUD and are always managed together. */
@Injectable()
export class PartnersService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  // ------------------------------ Vendors ------------------------------

  async listVendors(companyId: string, q: { search?: string; status?: string; isPrimeVendor?: boolean; page?: number; pageSize?: number }) {
    const { search, status, isPrimeVendor, page = 1, pageSize = 20 } = q;
    const where: Prisma.VendorWhereInput = {
      companyId,
      ...(status ? { status: status as any } : {}),
      ...(isPrimeVendor !== undefined ? { isPrimeVendor } : {}),
      ...(search
        ? { OR: [
            { name: { contains: search, mode: "insensitive" } },
            { vendorCode: { contains: search, mode: "insensitive" } },
            { contactName: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
          ] }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.client.vendor.count({ where }),
      this.prisma.client.vendor.findMany({
        where,
        orderBy: { name: "asc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { _count: { select: { submissions: true, requirements: true } } },
      }),
    ]);
    return { items, total, page, pageSize };
  }

  async createVendor(companyId: string, actorId: string, dto: UpsertVendorDto) {
    const vendor = await this.prisma.client.vendor.create({
      data: { companyId, ...dto, vendorCode: dto.vendorCode || (await this.nextCode(companyId, "vendor", "VEN")) },
    });
    await this.log(companyId, actorId, "Created", `vendor ${vendor.name}`);
    return vendor;
  }

  async updateVendor(companyId: string, actorId: string, id: string, dto: UpsertVendorDto) {
    await this.assertVendor(companyId, id);
    const { vendorCode, ...rest } = dto;
    const vendor = await this.prisma.client.vendor.update({ where: { id }, data: rest });
    await this.log(companyId, actorId, "Updated", `vendor ${vendor.name}`);
    return vendor;
  }

  async deleteVendor(companyId: string, actorId: string, id: string) {
    const vendor = await this.assertVendor(companyId, id);
    const inUse = await this.prisma.client.submission.count({ where: { OR: [{ vendorId: id }, { primeVendorId: id }] } });
    if (inUse > 0) {
      throw new BadRequestException(`Cannot delete "${vendor.name}" — it is referenced by ${inUse} submission(s). Mark it Inactive instead.`);
    }
    await this.prisma.client.vendor.delete({ where: { id } });
    await this.log(companyId, actorId, "Deleted", `vendor ${vendor.name}`);
    return { deleted: true };
  }

  // ------------------------------ Clients ------------------------------

  async listClients(companyId: string, q: { search?: string; status?: string; page?: number; pageSize?: number }) {
    const { search, status, page = 1, pageSize = 20 } = q;
    const where: Prisma.ClientWhereInput = {
      companyId,
      ...(status ? { status: status as any } : {}),
      ...(search
        ? { OR: [
            { name: { contains: search, mode: "insensitive" } },
            { clientCode: { contains: search, mode: "insensitive" } },
            { industry: { contains: search, mode: "insensitive" } },
          ] }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.client.client.count({ where }),
      this.prisma.client.client.findMany({
        where,
        orderBy: { name: "asc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { _count: { select: { submissions: true, requirements: true } } },
      }),
    ]);
    return { items, total, page, pageSize };
  }

  async createClient(companyId: string, actorId: string, dto: UpsertClientDto) {
    const client = await this.prisma.client.client.create({
      data: { companyId, ...dto, clientCode: dto.clientCode || (await this.nextCode(companyId, "client", "CLI")) },
    });
    await this.log(companyId, actorId, "Created", `client ${client.name}`);
    return client;
  }

  async updateClient(companyId: string, actorId: string, id: string, dto: UpsertClientDto) {
    await this.assertClient(companyId, id);
    const { clientCode, ...rest } = dto;
    const client = await this.prisma.client.client.update({ where: { id }, data: rest });
    await this.log(companyId, actorId, "Updated", `client ${client.name}`);
    return client;
  }

  async deleteClient(companyId: string, actorId: string, id: string) {
    const client = await this.assertClient(companyId, id);
    const inUse = await this.prisma.client.submission.count({ where: { clientId: id } });
    if (inUse > 0) {
      throw new BadRequestException(`Cannot delete "${client.name}" — it is referenced by ${inUse} submission(s). Mark it Inactive instead.`);
    }
    await this.prisma.client.client.delete({ where: { id } });
    await this.log(companyId, actorId, "Deleted", `client ${client.name}`);
    return { deleted: true };
  }

  // ---------------------------- Requirements ----------------------------

  async listRequirements(companyId: string, q: { search?: string; status?: string; clientId?: string; vendorId?: string; page?: number; pageSize?: number }) {
    const { search, status, clientId, vendorId, page = 1, pageSize = 20 } = q;
    const where: Prisma.RequirementWhereInput = {
      companyId,
      ...(status ? { status: status as any } : {}),
      ...(clientId ? { clientId } : {}),
      ...(vendorId ? { vendorId } : {}),
      ...(search
        ? { OR: [
            { title: { contains: search, mode: "insensitive" } },
            { requirementCode: { contains: search, mode: "insensitive" } },
            { primarySkill: { contains: search, mode: "insensitive" } },
          ] }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.client.requirement.count({ where }),
      this.prisma.client.requirement.findMany({
        where,
        orderBy: { receivedDate: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          client: { select: { id: true, name: true } },
          vendor: { select: { id: true, name: true } },
          _count: { select: { submissions: true } },
        },
      }),
    ]);
    return { items, total, page, pageSize };
  }

  async createRequirement(companyId: string, actorId: string, dto: UpsertRequirementDto) {
    const req = await this.prisma.client.requirement.create({
      data: {
        companyId,
        requirementCode: dto.requirementCode || (await this.nextCode(companyId, "requirement", "REQ")),
        title: dto.title,
        clientId: dto.clientId || null,
        vendorId: dto.vendorId || null,
        location: dto.location,
        workMode: dto.workMode,
        duration: dto.duration,
        positions: dto.positions ?? 1,
        primarySkill: dto.primarySkill,
        skills: dto.skills ?? [],
        experienceYears: dto.experienceYears,
        maxBillRate: dto.maxBillRate,
        visaRestrictions: dto.visaRestrictions ?? [],
        description: dto.description,
        receivedDate: dto.receivedDate ? new Date(dto.receivedDate) : new Date(),
        closingDate: dto.closingDate ? new Date(dto.closingDate) : null,
        status: dto.status,
      },
    });
    await this.log(companyId, actorId, "Created", `requirement ${req.title}`);
    return req;
  }

  async updateRequirement(companyId: string, actorId: string, id: string, dto: UpsertRequirementDto) {
    await this.assertRequirement(companyId, id);
    const req = await this.prisma.client.requirement.update({
      where: { id },
      data: {
        title: dto.title,
        clientId: dto.clientId || null,
        vendorId: dto.vendorId || null,
        location: dto.location,
        workMode: dto.workMode,
        duration: dto.duration,
        positions: dto.positions ?? 1,
        primarySkill: dto.primarySkill,
        skills: dto.skills ?? [],
        experienceYears: dto.experienceYears,
        maxBillRate: dto.maxBillRate,
        visaRestrictions: dto.visaRestrictions ?? [],
        description: dto.description,
        receivedDate: dto.receivedDate ? new Date(dto.receivedDate) : undefined,
        closingDate: dto.closingDate ? new Date(dto.closingDate) : null,
        status: dto.status,
      },
    });
    await this.log(companyId, actorId, "Updated", `requirement ${req.title}`);
    return req;
  }

  async deleteRequirement(companyId: string, actorId: string, id: string) {
    const req = await this.assertRequirement(companyId, id);
    const inUse = await this.prisma.client.submission.count({ where: { requirementId: id } });
    if (inUse > 0) {
      throw new BadRequestException(`Cannot delete "${req.title}" — it is referenced by ${inUse} submission(s). Close it instead.`);
    }
    await this.prisma.client.requirement.delete({ where: { id } });
    await this.log(companyId, actorId, "Deleted", `requirement ${req.title}`);
    return { deleted: true };
  }

  // ------------------------------ helpers ------------------------------

  /** Sequential per-company codes (VEN-1001, CLI-1001, REQ-1001). Counting is
   *  fine at this scale and produces far more readable IDs than a timestamp. */
  private async nextCode(companyId: string, model: "vendor" | "client" | "requirement", prefix: string) {
    const count = await (this.prisma.client[model] as any).count({ where: { companyId } });
    return `${prefix}-${1001 + count}`;
  }

  private async assertVendor(companyId: string, id: string) {
    const v = await this.prisma.client.vendor.findFirst({ where: { id, companyId } });
    if (!v) throw new NotFoundException("Vendor not found.");
    return v;
  }

  private async assertClient(companyId: string, id: string) {
    const c = await this.prisma.client.client.findFirst({ where: { id, companyId } });
    if (!c) throw new NotFoundException("Client not found.");
    return c;
  }

  private async assertRequirement(companyId: string, id: string) {
    const r = await this.prisma.client.requirement.findFirst({ where: { id, companyId } });
    if (!r) throw new NotFoundException("Requirement not found.");
    return r;
  }

  private log(companyId: string, userId: string, action: string, details: string) {
    return this.auditService.log({ companyId, userId, action, module: "Bench Sales", details });
  }
}
MODEOF

cat > 'apps/api/src/bench-sales/partners.controller.ts' << 'MODEOF'
import { Body, Controller, Delete, Get, Param, Post, Put, Query } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AppModule } from "@prisma/client";
import { PartnersService } from "./partners.service";
import { UpsertVendorDto, UpsertClientDto, UpsertRequirementDto } from "./dto/partners.dto";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { RequirePermission } from "../auth/decorators/module-permission.decorator";

type AuthedUser = { id: string; companyId: string };

@ApiTags("bench-sales")
@Controller("bench-sales")
export class PartnersController {
  constructor(private partners: PartnersService) {}

  // ---- Vendors ----
  @Get("vendors")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  listVendors(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("status") status?: string,
    @Query("isPrimeVendor") isPrimeVendor?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.partners.listVendors(user.companyId, {
      search, status,
      isPrimeVendor: isPrimeVendor === undefined ? undefined : isPrimeVendor === "true",
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Post("vendors")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  createVendor(@CurrentUser() user: AuthedUser, @Body() dto: UpsertVendorDto) {
    return this.partners.createVendor(user.companyId, user.id, dto);
  }

  @Put("vendors/:id")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  updateVendor(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertVendorDto) {
    return this.partners.updateVendor(user.companyId, user.id, id, dto);
  }

  @Delete("vendors/:id")
  @RequirePermission(AppModule.BENCH_SALES, "delete")
  deleteVendor(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.partners.deleteVendor(user.companyId, user.id, id);
  }

  // ---- Clients ----
  @Get("clients")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  listClients(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("status") status?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.partners.listClients(user.companyId, {
      search, status,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Post("clients")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  createClient(@CurrentUser() user: AuthedUser, @Body() dto: UpsertClientDto) {
    return this.partners.createClient(user.companyId, user.id, dto);
  }

  @Put("clients/:id")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  updateClient(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertClientDto) {
    return this.partners.updateClient(user.companyId, user.id, id, dto);
  }

  @Delete("clients/:id")
  @RequirePermission(AppModule.BENCH_SALES, "delete")
  deleteClient(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.partners.deleteClient(user.companyId, user.id, id);
  }

  // ---- Requirements ----
  @Get("requirements")
  @RequirePermission(AppModule.BENCH_SALES, "view")
  listRequirements(
    @CurrentUser() user: AuthedUser,
    @Query("search") search?: string,
    @Query("status") status?: string,
    @Query("clientId") clientId?: string,
    @Query("vendorId") vendorId?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.partners.listRequirements(user.companyId, {
      search, status, clientId, vendorId,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }

  @Post("requirements")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  createRequirement(@CurrentUser() user: AuthedUser, @Body() dto: UpsertRequirementDto) {
    return this.partners.createRequirement(user.companyId, user.id, dto);
  }

  @Put("requirements/:id")
  @RequirePermission(AppModule.BENCH_SALES, "edit")
  updateRequirement(@CurrentUser() user: AuthedUser, @Param("id") id: string, @Body() dto: UpsertRequirementDto) {
    return this.partners.updateRequirement(user.companyId, user.id, id, dto);
  }

  @Delete("requirements/:id")
  @RequirePermission(AppModule.BENCH_SALES, "delete")
  deleteRequirement(@CurrentUser() user: AuthedUser, @Param("id") id: string) {
    return this.partners.deleteRequirement(user.companyId, user.id, id);
  }
}
MODEOF

cat > 'apps/api/src/bench-sales/bench-sales.module.ts' << 'MODEOF'
import { Module } from "@nestjs/common";
import { PartnersService } from "./partners.service";
import { PartnersController } from "./partners.controller";
import { AuditModule } from "../audit/audit.module";

@Module({
  imports: [AuditModule],
  providers: [PartnersService],
  controllers: [PartnersController],
})
export class BenchSalesModule {}
MODEOF

cat > 'apps/api/src/app.module.ts' << 'MODEOF'
import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ConfigModule } from "@nestjs/config";
import { ThrottlerModule } from "@nestjs/throttler";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { AuditModule } from "./audit/audit.module";
import { DashboardModule } from "./dashboard/dashboard.module";
import { EmployeesModule } from "./employees/employees.module";
import { PayrollModule } from "./payroll/payroll.module";
import { ExpensesModule } from "./expenses/expenses.module";
import { RevenueModule } from "./revenue/revenue.module";
import { ReportsModule } from "./reports/reports.module";
import { SettingsModule } from "./settings/settings.module";
import { RecruitmentModule } from "./recruitment/recruitment.module";
import { HealthModule } from "./health/health.module";
import { BenchSalesModule } from "./bench-sales/bench-sales.module";
import { JwtAuthGuard } from "./auth/guards/jwt-auth.guard";
import { RolesGuard } from "./auth/guards/roles.guard";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]), // global rate limit; auth endpoints tighten further
    PrismaModule,
    AuthModule,
    UsersModule,
    AuditModule,
    DashboardModule,
    EmployeesModule,
    PayrollModule,
    ExpensesModule,
    RevenueModule,
    ReportsModule,
    SettingsModule,
    RecruitmentModule,
    HealthModule,
    BenchSalesModule,
    // Next modules land here in this order, one at a time:
    // AiModule
  ],
  providers: [
    // Applied globally: every route requires a valid JWT unless marked @Public(),
    // and every route enforcing @Roles(...)/@RequirePermission(...) gets checked.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
MODEOF

cat > 'apps/web/hooks/use-bench-partners.ts' << 'MODEOF'
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetchClient } from "@/lib/api-client-browser";

export interface Vendor {
  id: string; vendorCode: string; name: string;
  contactName?: string | null; email?: string | null; phone?: string | null; website?: string | null;
  address?: string | null; city?: string | null; state?: string | null; country?: string | null;
  taxId?: string | null; paymentTerms?: string | null;
  isPrimeVendor: boolean; status: string; notes?: string | null;
  _count: { submissions: number; requirements: number };
}

export interface Client {
  id: string; clientCode: string; name: string; industry?: string | null;
  contactName?: string | null; email?: string | null; phone?: string | null; website?: string | null;
  address?: string | null; city?: string | null; state?: string | null; country?: string | null;
  status: string; notes?: string | null;
  _count: { submissions: number; requirements: number };
}

export interface Requirement {
  id: string; requirementCode: string; title: string;
  client?: { id: string; name: string } | null;
  vendor?: { id: string; name: string } | null;
  location?: string | null; workMode?: string | null; duration?: string | null;
  positions: number; primarySkill?: string | null; skills: string[];
  experienceYears?: string | number | null; maxBillRate?: string | number | null;
  visaRestrictions: string[]; description?: string | null;
  receivedDate: string; closingDate?: string | null; status: string;
  _count: { submissions: number };
}

function q(params: Record<string, unknown>) {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== "") s.set(k, String(v)); });
  const qs = s.toString();
  return qs ? `?${qs}` : "";
}

type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };

/** Generic CRUD hook factory — vendors, clients, and requirements share the
 *  same endpoint shape, so this avoids three near-identical blocks. */
function crud<T>(resource: "vendors" | "clients" | "requirements") {
  return {
    useList: (params: Record<string, unknown>) =>
      useQuery({
        queryKey: ["bench-sales", resource, params],
        queryFn: () => apiFetchClient.get<Paged<T>>(`/api/bench-sales/${resource}${q(params)}`),
      }),
    useCreate: () => {
      const qc = useQueryClient();
      return useMutation({
        mutationFn: (data: Record<string, unknown>) => apiFetchClient.post(`/api/bench-sales/${resource}`, data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ["bench-sales"] }),
      });
    },
    useUpdate: (id: string) => {
      const qc = useQueryClient();
      return useMutation({
        mutationFn: (data: Record<string, unknown>) => apiFetchClient.put(`/api/bench-sales/${resource}/${id}`, data),
        onSuccess: () => qc.invalidateQueries({ queryKey: ["bench-sales"] }),
      });
    },
    useDelete: () => {
      const qc = useQueryClient();
      return useMutation({
        mutationFn: (id: string) => apiFetchClient.delete(`/api/bench-sales/${resource}/${id}`),
        onSuccess: () => qc.invalidateQueries({ queryKey: ["bench-sales"] }),
      });
    },
  };
}

const vendorsApi = crud<Vendor>("vendors");
const clientsApi = crud<Client>("clients");
const requirementsApi = crud<Requirement>("requirements");

export const useVendors = vendorsApi.useList;
export const useCreateVendor = vendorsApi.useCreate;
export const useUpdateVendor = vendorsApi.useUpdate;
export const useDeleteVendor = vendorsApi.useDelete;

export const useClients = clientsApi.useList;
export const useCreateClient = clientsApi.useCreate;
export const useUpdateClient = clientsApi.useUpdate;
export const useDeleteClient = clientsApi.useDelete;

export const useRequirements = requirementsApi.useList;
export const useCreateRequirement = requirementsApi.useCreate;
export const useUpdateRequirement = requirementsApi.useUpdate;
export const useDeleteRequirement = requirementsApi.useDelete;
MODEOF

cat > 'apps/web/components/bench-partner-dialogs.tsx' << 'MODEOF'
"use client";

import { useState } from "react";
import { DialogShell } from "@/components/ui";
import { useVendors, useClients } from "@/hooks/use-bench-partners";

const inputClass = "mt-1 w-full rounded-[7px] border border-[#d5dce6] bg-white px-[9px] py-2 text-[#263449]";
const labelClass = "text-[12px] font-semibold text-[#526176]";
const PARTNER_STATUSES = ["ACTIVE", "INACTIVE", "BLACKLISTED"];
const REQ_STATUSES = ["OPEN", "SUBMITTED", "ON_HOLD", "FILLED", "CLOSED", "CANCELLED"];
const WORK_MODES = ["Remote", "Hybrid", "Onsite"];

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`${labelClass} ${wide ? "md:col-span-2" : ""}`}>
      {label}
      {children}
    </label>
  );
}

export function VendorDialog({ title, initial, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void; isPending?: boolean; error?: string;
}) {
  const [v, setV] = useState<any>({
    name: "", contactName: "", email: "", phone: "", website: "", address: "",
    city: "", state: "", country: "USA", taxId: "", paymentTerms: "Net 30",
    isPrimeVendor: false, status: "ACTIVE", notes: "", ...initial,
  });
  const set = (k: string) => (e: any) =>
    setV({ ...v, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  return (
    <DialogShell
      title={title}
      onCancel={onCancel}
      wide
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onSave(v)} disabled={isPending || !v.name.trim()} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Save vendor"}
          </button>
        </>
      }
    >
      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="VENDOR NAME"><input className={inputClass} value={v.name} onChange={set("name")} /></Field>
        <Field label="CONTACT NAME"><input className={inputClass} value={v.contactName ?? ""} onChange={set("contactName")} /></Field>
        <Field label="EMAIL"><input type="email" className={inputClass} value={v.email ?? ""} onChange={set("email")} /></Field>
        <Field label="PHONE"><input className={inputClass} value={v.phone ?? ""} onChange={set("phone")} /></Field>
        <Field label="WEBSITE"><input className={inputClass} value={v.website ?? ""} onChange={set("website")} /></Field>
        <Field label="TAX ID"><input className={inputClass} value={v.taxId ?? ""} onChange={set("taxId")} /></Field>
        <Field label="ADDRESS" wide><input className={inputClass} value={v.address ?? ""} onChange={set("address")} /></Field>
        <Field label="CITY"><input className={inputClass} value={v.city ?? ""} onChange={set("city")} /></Field>
        <Field label="STATE"><input className={inputClass} value={v.state ?? ""} onChange={set("state")} /></Field>
        <Field label="COUNTRY"><input className={inputClass} value={v.country ?? ""} onChange={set("country")} /></Field>
        <Field label="PAYMENT TERMS"><input className={inputClass} value={v.paymentTerms ?? ""} onChange={set("paymentTerms")} /></Field>
        <Field label="STATUS">
          <select className={inputClass} value={v.status} onChange={set("status")}>
            {PARTNER_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
        </Field>
        <label className="mt-6 flex items-center gap-2 text-[13px]">
          <input type="checkbox" checked={!!v.isPrimeVendor} onChange={set("isPrimeVendor")} />
          Prime vendor (direct client relationship)
        </label>
        <Field label="NOTES" wide><textarea rows={2} className={inputClass} value={v.notes ?? ""} onChange={set("notes")} /></Field>
      </div>
    </DialogShell>
  );
}

export function ClientDialog({ title, initial, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void; isPending?: boolean; error?: string;
}) {
  const [v, setV] = useState<any>({
    name: "", industry: "", contactName: "", email: "", phone: "", website: "",
    address: "", city: "", state: "", country: "USA", status: "ACTIVE", notes: "", ...initial,
  });
  const set = (k: string) => (e: any) => setV({ ...v, [k]: e.target.value });

  return (
    <DialogShell
      title={title}
      onCancel={onCancel}
      wide
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onSave(v)} disabled={isPending || !v.name.trim()} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Save client"}
          </button>
        </>
      }
    >
      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="CLIENT NAME"><input className={inputClass} value={v.name} onChange={set("name")} /></Field>
        <Field label="INDUSTRY"><input className={inputClass} value={v.industry ?? ""} onChange={set("industry")} /></Field>
        <Field label="CONTACT NAME"><input className={inputClass} value={v.contactName ?? ""} onChange={set("contactName")} /></Field>
        <Field label="EMAIL"><input type="email" className={inputClass} value={v.email ?? ""} onChange={set("email")} /></Field>
        <Field label="PHONE"><input className={inputClass} value={v.phone ?? ""} onChange={set("phone")} /></Field>
        <Field label="WEBSITE"><input className={inputClass} value={v.website ?? ""} onChange={set("website")} /></Field>
        <Field label="ADDRESS" wide><input className={inputClass} value={v.address ?? ""} onChange={set("address")} /></Field>
        <Field label="CITY"><input className={inputClass} value={v.city ?? ""} onChange={set("city")} /></Field>
        <Field label="STATE"><input className={inputClass} value={v.state ?? ""} onChange={set("state")} /></Field>
        <Field label="COUNTRY"><input className={inputClass} value={v.country ?? ""} onChange={set("country")} /></Field>
        <Field label="STATUS">
          <select className={inputClass} value={v.status} onChange={set("status")}>
            {PARTNER_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
        </Field>
        <Field label="NOTES" wide><textarea rows={2} className={inputClass} value={v.notes ?? ""} onChange={set("notes")} /></Field>
      </div>
    </DialogShell>
  );
}

export function RequirementDialog({ title, initial, onCancel, onSave, isPending, error }: {
  title: string; initial?: any; onCancel: () => void; onSave: (v: any) => void; isPending?: boolean; error?: string;
}) {
  const [v, setV] = useState<any>({
    title: "", clientId: "", vendorId: "", location: "", workMode: "Remote", duration: "",
    positions: 1, primarySkill: "", skills: [], experienceYears: 0, maxBillRate: 0,
    visaRestrictions: [], description: "", receivedDate: "", closingDate: "", status: "OPEN", ...initial,
  });
  const { data: vendors } = useVendors({ pageSize: 200, status: "ACTIVE" });
  const { data: clients } = useClients({ pageSize: 200, status: "ACTIVE" });
  const set = (k: string) => (e: any) =>
    setV({ ...v, [k]: e.target.type === "number" ? Number(e.target.value) : e.target.value });

  return (
    <DialogShell
      title={title}
      onCancel={onCancel}
      wide
      footer={
        <>
          <button onClick={onCancel} className="btn-secondary">Cancel</button>
          <button onClick={() => onSave(v)} disabled={isPending || !v.title.trim()} className="btn-primary disabled:opacity-60">
            {isPending ? "Saving…" : "Save requirement"}
          </button>
        </>
      }
    >
      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field label="JOB TITLE" wide><input className={inputClass} value={v.title} onChange={set("title")} placeholder="e.g. Senior React Developer" /></Field>
        <Field label="CLIENT">
          <select className={inputClass} value={v.clientId ?? ""} onChange={set("clientId")}>
            <option value="">Select…</option>
            {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="VENDOR">
          <select className={inputClass} value={v.vendorId ?? ""} onChange={set("vendorId")}>
            <option value="">Select…</option>
            {vendors?.items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </Field>
        <Field label="LOCATION"><input className={inputClass} value={v.location ?? ""} onChange={set("location")} /></Field>
        <Field label="WORK MODE">
          <select className={inputClass} value={v.workMode ?? ""} onChange={set("workMode")}>
            {WORK_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </Field>
        <Field label="DURATION"><input className={inputClass} value={v.duration ?? ""} onChange={set("duration")} placeholder="e.g. 12 months" /></Field>
        <Field label="POSITIONS"><input type="number" min={1} className={inputClass} value={v.positions} onChange={set("positions")} /></Field>
        <Field label="PRIMARY SKILL"><input className={inputClass} value={v.primarySkill ?? ""} onChange={set("primarySkill")} /></Field>
        <Field label="EXPERIENCE (YEARS)"><input type="number" step="0.5" min={0} className={inputClass} value={v.experienceYears ?? 0} onChange={set("experienceYears")} /></Field>
        <Field label="MAX BILL RATE"><input type="number" step="0.01" min={0} className={inputClass} value={v.maxBillRate ?? 0} onChange={set("maxBillRate")} /></Field>
        <Field label="STATUS">
          <select className={inputClass} value={v.status} onChange={set("status")}>
            {REQ_STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
          </select>
        </Field>
        <Field label="RECEIVED DATE"><input type="date" className={inputClass} value={v.receivedDate ?? ""} onChange={set("receivedDate")} /></Field>
        <Field label="CLOSING DATE"><input type="date" className={inputClass} value={v.closingDate ?? ""} onChange={set("closingDate")} /></Field>
        <Field label="SKILLS (comma-separated)" wide>
          <input className={inputClass} value={(v.skills ?? []).join(", ")}
            onChange={(e) => setV({ ...v, skills: e.target.value.split(",").map((x: string) => x.trim()).filter(Boolean) })} />
        </Field>
        <Field label="VISA RESTRICTIONS (comma-separated)" wide>
          <input className={inputClass} value={(v.visaRestrictions ?? []).join(", ")}
            onChange={(e) => setV({ ...v, visaRestrictions: e.target.value.split(",").map((x: string) => x.trim()).filter(Boolean) })}
            placeholder="e.g. No H-1B transfer, USC/GC only" />
        </Field>
        <Field label="DESCRIPTION" wide><textarea rows={3} className={inputClass} value={v.description ?? ""} onChange={set("description")} /></Field>
      </div>
    </DialogShell>
  );
}
MODEOF

cat > 'apps/web/components/sidebar-nav.tsx' << 'MODEOF'
"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState } from "react";

// Bench Sales is a nested group — a parent that expands to reveal its
// sub-pages, so the sidebar stays readable as the module count grows.
const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "▦" },
  { href: "/employees", label: "Employees", icon: "♙" },
  { href: "/recruitment", label: "Recruitment", icon: "◇" },
  {
    label: "Bench Sales",
    icon: "◈",
    children: [
      { href: "/bench-sales", label: "Dashboard" },
      { href: "/bench-sales/consultants", label: "Consultants" },
      { href: "/bench-sales/submissions", label: "Submissions" },
      { href: "/bench-sales/interviews", label: "Interviews" },
      { href: "/bench-sales/partners", label: "Vendors & Clients" },
      { href: "/bench-sales/requirements", label: "Requirements" },
      { href: "/bench-sales/reports", label: "Reports" },
    ],
  },
  { href: "/payroll", label: "Payroll", icon: "▤" },
  { href: "/expenses", label: "Expenses", icon: "◫" },
  { href: "/revenue", label: "Revenue", icon: "↗" },
  { href: "/reports", label: "Reports", icon: "▥" },
  { href: "/settings", label: "Settings", icon: "⚙" },
];

export function SidebarNav({ userName, companyName }: { userName?: string | null; companyName?: string }) {
  const pathname = usePathname();
  const benchSalesActive = pathname.startsWith("/bench-sales");
  const [benchOpen, setBenchOpen] = useState(benchSalesActive);

  const initials = (userName ?? "")
    .split(/[\s@.]/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "U";

  const isActive = (href: string) =>
    href === "/bench-sales" ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  return (
    <aside className="flex w-[250px] shrink-0 flex-col gap-6 overflow-y-auto bg-navy px-3.5 py-6 text-[#d7e1ee]">
      <Link href="/dashboard" className="mx-2.5 block rounded-[10px] bg-white px-4 py-3">
        <Image src="/logo.png" alt="Invergis Technologies" width={180} height={54} priority className="h-auto w-full" />
      </Link>

      <div className="rounded-[10px] bg-navy-light px-2.5 py-3.5 font-semibold text-white">
        {companyName ?? "Invergis Technologies"}
        <small className="mt-0.5 block font-normal text-sidebar-muted">Payroll workspace</small>
      </div>

      <nav className="grid gap-1">
        {NAV.map((item) => {
          if (!item.children) {
            const active = isActive(item.href!);
            return (
              <Link
                key={item.href}
                href={item.href!}
                className={`flex items-center gap-[11px] rounded-lg px-3 py-[11px] no-underline transition-colors ${
                  active ? "bg-navy-hover text-white" : "text-sidebar-text hover:bg-navy-hover hover:text-white"
                }`}
              >
                <span className="w-[17px] text-center">{item.icon}</span>
                {item.label}
              </Link>
            );
          }

          return (
            <div key={item.label}>
              <button
                onClick={() => setBenchOpen((o) => !o)}
                className={`flex w-full items-center gap-[11px] rounded-lg px-3 py-[11px] text-left transition-colors ${
                  benchSalesActive ? "bg-navy-hover text-white" : "text-sidebar-text hover:bg-navy-hover hover:text-white"
                }`}
              >
                <span className="w-[17px] text-center">{item.icon}</span>
                <span className="flex-1">{item.label}</span>
                <span className="text-[10px]">{benchOpen ? "▾" : "▸"}</span>
              </button>
              {benchOpen && (
                <div className="mt-0.5 grid gap-0.5 border-l border-navy-border pl-3 ml-[19px]">
                  {item.children.map((child) => (
                    <Link
                      key={child.href}
                      href={child.href}
                      className={`rounded-md px-3 py-2 text-[13px] no-underline transition-colors ${
                        isActive(child.href) ? "bg-navy-hover font-semibold text-white" : "text-sidebar-muted hover:text-white"
                      }`}
                    >
                      {child.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="mt-auto flex items-center gap-2.5 border-t border-navy-border px-2.5 pt-[13px]">
        <span className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-[#3d92d4] font-extrabold text-[#123]">
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <strong className="block truncate text-white">{userName ?? "User"}</strong>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="block cursor-pointer border-0 bg-transparent p-0 text-left text-sidebar-muted hover:text-white"
          >
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}
MODEOF

cat > 'apps/web/app/(dashboard)/bench-sales/page.tsx' << 'MODEOF'
"use client";

import Link from "next/link";
import { useVendors, useClients, useRequirements } from "@/hooks/use-bench-partners";
import { PageHeader, Metric, Panel } from "@/components/ui";

// Placeholder landing page. The full metrics dashboard (bench aging, submission
// funnel, interview conversion, top vendors/clients) lands in a later stage once
// consultants, submissions, and interviews exist to aggregate.
export default function BenchSalesHome() {
  const { data: vendors } = useVendors({ pageSize: 1 });
  const { data: clients } = useClients({ pageSize: 1 });
  const { data: requirements } = useRequirements({ pageSize: 1, status: "OPEN" });

  const sections = [
    { href: "/bench-sales/consultants", title: "Consultants", desc: "Bench database with visa, skills, and rate details.", ready: false },
    { href: "/bench-sales/submissions", title: "Submissions", desc: "Track profiles submitted to vendors and clients.", ready: false },
    { href: "/bench-sales/interviews", title: "Interviews", desc: "Schedule rounds and record feedback.", ready: false },
    { href: "/bench-sales/partners", title: "Vendors & Clients", desc: "Manage partner relationships.", ready: true },
    { href: "/bench-sales/requirements", title: "Requirements", desc: "Open positions to submit against.", ready: true },
    { href: "/bench-sales/reports", title: "Reports", desc: "Availability, aging, visa expiry, and performance.", ready: false },
  ];

  return (
    <div>
      <PageHeader
        title="Bench Sales"
        subtitle="Consultant marketing, submissions, and placements."
      />

      <section className="mb-[21px] grid grid-cols-2 gap-3.5 md:grid-cols-4">
        <Metric label="VENDORS" value={vendors?.total ?? "…"} note="Partner network" />
        <Metric label="CLIENTS" value={clients?.total ?? "…"} note="End clients" />
        <Metric label="OPEN REQUIREMENTS" value={requirements?.total ?? "…"} note="Accepting submissions" />
        <Metric label="CONSULTANTS" value="—" note="Coming next" />
      </section>

      <Panel title="Module sections">
        <div className="grid gap-3 p-[18px] pt-0 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((s) =>
            s.ready ? (
              <Link key={s.href} href={s.href} className="rounded-[10px] border border-line p-4 no-underline transition-all hover:border-blue-bright hover:shadow-[0_4px_12px_#0E65A726]">
                <div className="font-bold text-ink">{s.title}</div>
                <div className="mt-1 text-[12px] text-muted">{s.desc}</div>
              </Link>
            ) : (
              <div key={s.href} className="rounded-[10px] border border-dashed border-line bg-[#f6f8fc] p-4">
                <div className="font-bold text-muted">{s.title}</div>
                <div className="mt-1 text-[12px] text-muted">{s.desc}</div>
                <div className="mt-2 text-[11px] font-bold uppercase text-muted">Coming next</div>
              </div>
            ),
          )}
        </div>
      </Panel>
    </div>
  );
}
MODEOF

cat > 'apps/web/app/(dashboard)/bench-sales/partners/page.tsx' << 'MODEOF'
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useVendors, useCreateVendor, useUpdateVendor, useDeleteVendor,
  useClients, useCreateClient, useUpdateClient, useDeleteClient,
  type Vendor, type Client,
} from "@/hooks/use-bench-partners";
import { VendorDialog, ClientDialog } from "@/components/bench-partner-dialogs";
import { PageHeader, Panel, TableFoot, StatusPill, EmptyRow, ConfirmDialog } from "@/components/ui";

const PAGE_SIZE = 15;
const STATUSES = ["ACTIVE", "INACTIVE", "BLACKLISTED"];

export default function PartnersPage() {
  const [tab, setTab] = useState<"vendors" | "clients">("vendors");

  return (
    <div>
      <PageHeader
        title="Vendors & Clients"
        subtitle="Manage the vendor and client relationships your submissions run through."
        actions={<Link href="/bench-sales" className="btn-secondary">← Bench Sales</Link>}
      />

      <div className="mb-[19px] flex flex-wrap gap-[7px] rounded-[11px] border border-line bg-white p-3.5">
        {(["vendors", "clients"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-full border px-[13px] py-2 text-[12.5px] font-semibold capitalize transition-colors ${
              tab === t ? "border-blue bg-blue text-white" : "border-line bg-white text-[#526176] hover:bg-[#f3f6fb]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "vendors" ? <VendorsTab /> : <ClientsTab />}
    </div>
  );
}

function VendorsTab() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [primeOnly, setPrimeOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [active, setActive] = useState<Vendor | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vendor | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useVendors({ search, status, isPrimeVendor: primeOnly || undefined, page, pageSize: PAGE_SIZE });
  const createVendor = useCreateVendor();
  const updateVendor = useUpdateVendor(active?.id ?? "");
  const deleteVendor = useDeleteVendor();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <div className="space-y-3">
      <section className="filters">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search vendor, contact, or email" className="input min-w-[240px] flex-1" />
        <label className="filter-label">STATUS
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[140px]">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-[12px] font-semibold text-muted">
          <input type="checkbox" checked={primeOnly} onChange={(e) => { setPrimeOnly(e.target.checked); setPage(1); }} />
          Prime vendors only
        </label>
        <span className="flex-1" />
        <button onClick={() => setDialogMode("add")} className="btn-primary">＋ Add vendor</button>
      </section>

      {error && <div className="rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}

      <Panel title="Vendors" subtitle={data ? `${data.total} total` : "Loading…"}>
        <div className="overflow-auto">
          <table className="data-table min-w-[900px]">
            <thead>
              <tr>
                {["Vendor ID", "Name", "Contact", "Email", "Phone", "Location", "Prime", "Submissions", "Status", "Actions"].map((h) => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={10} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={10} message="No vendors yet — add your first one." />
                : items.map((v) => (
                  <tr key={v.id}>
                    <td className="font-mono text-[12px]">{v.vendorCode}</td>
                    <td className="font-bold">{v.name}</td>
                    <td>{v.contactName ?? "—"}</td>
                    <td className="text-[12px]">{v.email ?? "—"}</td>
                    <td className="text-[12px]">{v.phone ?? "—"}</td>
                    <td className="text-[12px]">{[v.city, v.state].filter(Boolean).join(", ") || "—"}</td>
                    <td>{v.isPrimeVendor ? <span className="status-positive">Prime</span> : <span className="text-muted">—</span>}</td>
                    <td>{v._count.submissions}</td>
                    <td><StatusPill status={v.status} /></td>
                    <td>
                      <div className="flex gap-1.5">
                        <button onClick={() => { setActive(v); setDialogMode("edit"); }} className="icon-btn">Edit</button>
                        <button onClick={() => { setError(null); setDeleteTarget(v); }} className="icon-btn-danger">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <TableFoot showing={items.length} total={data?.total ?? 0} page={page} totalPages={totalPages}
          label="vendors" onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)} />
      </Panel>

      {dialogMode && (
        <VendorDialog
          title={dialogMode === "edit" ? "Edit vendor" : "Add vendor"}
          initial={dialogMode === "edit" ? active : undefined}
          onCancel={() => { setDialogMode(null); setActive(null); }}
          onSave={(v) => {
            if (dialogMode === "edit" && active) updateVendor.mutate(v, { onSuccess: () => { setDialogMode(null); setActive(null); } });
            else createVendor.mutate(v, { onSuccess: () => setDialogMode(null) });
          }}
          isPending={createVendor.isPending || updateVendor.isPending}
          error={(createVendor.error as Error)?.message || (updateVendor.error as Error)?.message}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete vendor"
          message={`Delete ${deleteTarget.name}?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteVendor.mutate(deleteTarget.id, {
            onSuccess: () => setDeleteTarget(null),
            onError: (e: any) => { setError(e.message); setDeleteTarget(null); },
          })}
          isPending={deleteVendor.isPending}
        />
      )}
    </div>
  );
}

function ClientsTab() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [active, setActive] = useState<Client | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useClients({ search, status, page, pageSize: PAGE_SIZE });
  const createClient = useCreateClient();
  const updateClient = useUpdateClient(active?.id ?? "");
  const deleteClient = useDeleteClient();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <div className="space-y-3">
      <section className="filters">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search client or industry" className="input min-w-[240px] flex-1" />
        <label className="filter-label">STATUS
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[140px]">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
          </select>
        </label>
        <span className="flex-1" />
        <button onClick={() => setDialogMode("add")} className="btn-primary">＋ Add client</button>
      </section>

      {error && <div className="rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}

      <Panel title="Clients" subtitle={data ? `${data.total} total` : "Loading…"}>
        <div className="overflow-auto">
          <table className="data-table min-w-[900px]">
            <thead>
              <tr>
                {["Client ID", "Name", "Industry", "Contact", "Email", "Location", "Requirements", "Submissions", "Status", "Actions"].map((h) => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={10} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={10} message="No clients yet — add your first one." />
                : items.map((c) => (
                  <tr key={c.id}>
                    <td className="font-mono text-[12px]">{c.clientCode}</td>
                    <td className="font-bold">{c.name}</td>
                    <td>{c.industry ?? "—"}</td>
                    <td>{c.contactName ?? "—"}</td>
                    <td className="text-[12px]">{c.email ?? "—"}</td>
                    <td className="text-[12px]">{[c.city, c.state].filter(Boolean).join(", ") || "—"}</td>
                    <td>{c._count.requirements}</td>
                    <td>{c._count.submissions}</td>
                    <td><StatusPill status={c.status} /></td>
                    <td>
                      <div className="flex gap-1.5">
                        <button onClick={() => { setActive(c); setDialogMode("edit"); }} className="icon-btn">Edit</button>
                        <button onClick={() => { setError(null); setDeleteTarget(c); }} className="icon-btn-danger">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <TableFoot showing={items.length} total={data?.total ?? 0} page={page} totalPages={totalPages}
          label="clients" onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)} />
      </Panel>

      {dialogMode && (
        <ClientDialog
          title={dialogMode === "edit" ? "Edit client" : "Add client"}
          initial={dialogMode === "edit" ? active : undefined}
          onCancel={() => { setDialogMode(null); setActive(null); }}
          onSave={(v) => {
            if (dialogMode === "edit" && active) updateClient.mutate(v, { onSuccess: () => { setDialogMode(null); setActive(null); } });
            else createClient.mutate(v, { onSuccess: () => setDialogMode(null) });
          }}
          isPending={createClient.isPending || updateClient.isPending}
          error={(createClient.error as Error)?.message || (updateClient.error as Error)?.message}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete client"
          message={`Delete ${deleteTarget.name}?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteClient.mutate(deleteTarget.id, {
            onSuccess: () => setDeleteTarget(null),
            onError: (e: any) => { setError(e.message); setDeleteTarget(null); },
          })}
          isPending={deleteClient.isPending}
        />
      )}
    </div>
  );
}
MODEOF

cat > 'apps/web/app/(dashboard)/bench-sales/requirements/page.tsx' << 'MODEOF'
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  useRequirements, useCreateRequirement, useUpdateRequirement, useDeleteRequirement,
  useVendors, useClients, type Requirement,
} from "@/hooks/use-bench-partners";
import { RequirementDialog } from "@/components/bench-partner-dialogs";
import { PageHeader, Metric, Panel, TableFoot, StatusPill, EmptyRow, ConfirmDialog } from "@/components/ui";

const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n || 0);

const PAGE_SIZE = 15;
const STATUSES = ["OPEN", "SUBMITTED", "ON_HOLD", "FILLED", "CLOSED", "CANCELLED"];

export default function RequirementsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [clientId, setClientId] = useState("");
  const [vendorId, setVendorId] = useState("");
  const [page, setPage] = useState(1);
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [active, setActive] = useState<Requirement | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Requirement | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useRequirements({ search, status, clientId, vendorId, page, pageSize: PAGE_SIZE });
  const { data: vendors } = useVendors({ pageSize: 200, status: "ACTIVE" });
  const { data: clients } = useClients({ pageSize: 200, status: "ACTIVE" });
  const createReq = useCreateRequirement();
  const updateReq = useUpdateRequirement(active?.id ?? "");
  const deleteReq = useDeleteRequirement();

  const items = data?.items ?? [];
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  const openCount = items.filter((r) => r.status === "OPEN").length;
  const totalPositions = items.filter((r) => r.status === "OPEN").reduce((s, r) => s + r.positions, 0);
  const filledCount = items.filter((r) => r.status === "FILLED").length;

  function exportCsv() {
    const header = ["Requirement ID", "Title", "Client", "Vendor", "Location", "Skill", "Positions", "Max bill rate", "Status"];
    const lines = items.map((r) => [
      r.requirementCode, r.title, r.client?.name ?? "", r.vendor?.name ?? "",
      r.location ?? "", r.primarySkill ?? "", r.positions, r.maxBillRate ?? "", r.status,
    ].join(","));
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "requirements.csv"; link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <PageHeader
        title="Requirements"
        subtitle="Open positions from clients and vendors that consultants can be submitted against."
        actions={
          <>
            <Link href="/bench-sales" className="btn-secondary">← Bench Sales</Link>
            <button onClick={exportCsv} className="btn-secondary">⇩ Export CSV</button>
            <button onClick={() => setDialogMode("add")} className="btn-primary">＋ Add requirement</button>
          </>
        }
      />

      <section className="mb-[21px] grid grid-cols-2 gap-3.5 md:grid-cols-4">
        <Metric label="TOTAL REQUIREMENTS" value={data?.total ?? "…"} note="All time" />
        <Metric label="OPEN ON THIS PAGE" value={openCount} note="Accepting submissions" />
        <Metric label="OPEN POSITIONS" value={totalPositions} note="Seats to fill" />
        <Metric label="FILLED" value={filledCount} note="Placed" good />
      </section>

      <section className="filters">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search title, ID, or skill" className="input min-w-[220px] flex-1" />
        <label className="filter-label">CLIENT
          <select value={clientId} onChange={(e) => { setClientId(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[150px]">
            <option value="">All clients</option>
            {clients?.items.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="filter-label">VENDOR
          <select value={vendorId} onChange={(e) => { setVendorId(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[150px]">
            <option value="">All vendors</option>
            {vendors?.items.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </label>
        <label className="filter-label">STATUS
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input ml-1.5 min-w-[140px]">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
          </select>
        </label>
        <span className="flex-1" />
        <button onClick={() => { setSearch(""); setStatus(""); setClientId(""); setVendorId(""); setPage(1); }} className="btn-secondary">Reset filters</button>
      </section>

      {error && <div className="mb-3 rounded-lg bg-bad-bg px-3 py-2.5 text-[13px] font-semibold text-bad">{error}</div>}

      <Panel title="Requirement list" subtitle={data ? `${data.total} total` : "Loading…"}>
        <div className="overflow-auto">
          <table className="data-table min-w-[1050px]">
            <thead>
              <tr>
                {["Req ID", "Title", "Client", "Vendor", "Location", "Mode", "Primary skill", "Exp", "Positions", "Max rate", "Submissions", "Status", "Actions"].map((h) => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {isLoading ? <EmptyRow colSpan={13} message="Loading…" />
                : items.length === 0 ? <EmptyRow colSpan={13} message="No requirements match your filters." />
                : items.map((r) => (
                  <tr key={r.id}>
                    <td className="font-mono text-[12px]">{r.requirementCode}</td>
                    <td className="font-bold">{r.title}</td>
                    <td>{r.client?.name ?? "—"}</td>
                    <td>{r.vendor?.name ?? "—"}</td>
                    <td className="text-[12px]">{r.location ?? "—"}</td>
                    <td className="text-[12px]">{r.workMode ?? "—"}</td>
                    <td>{r.primarySkill ?? "—"}</td>
                    <td>{r.experienceYears ? `${Number(r.experienceYears)}y` : "—"}</td>
                    <td>{r.positions}</td>
                    <td>{Number(r.maxBillRate) > 0 ? `${money(Number(r.maxBillRate))}/hr` : "—"}</td>
                    <td>{r._count.submissions}</td>
                    <td><StatusPill status={r.status} /></td>
                    <td>
                      <div className="flex gap-1.5">
                        <button onClick={() => { setActive(r); setDialogMode("edit"); }} className="icon-btn">Edit</button>
                        <button onClick={() => { setError(null); setDeleteTarget(r); }} className="icon-btn-danger">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <TableFoot showing={items.length} total={data?.total ?? 0} page={page} totalPages={totalPages}
          label="requirements" onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)} />
      </Panel>

      {dialogMode && (
        <RequirementDialog
          title={dialogMode === "edit" ? "Edit requirement" : "Add requirement"}
          initial={dialogMode === "edit" && active ? {
            ...active,
            clientId: active.client?.id ?? "",
            vendorId: active.vendor?.id ?? "",
            experienceYears: Number(active.experienceYears ?? 0),
            maxBillRate: Number(active.maxBillRate ?? 0),
            receivedDate: active.receivedDate?.slice(0, 10) ?? "",
            closingDate: active.closingDate?.slice(0, 10) ?? "",
          } : undefined}
          onCancel={() => { setDialogMode(null); setActive(null); }}
          onSave={(v) => {
            if (dialogMode === "edit" && active) updateReq.mutate(v, { onSuccess: () => { setDialogMode(null); setActive(null); } });
            else createReq.mutate(v, { onSuccess: () => setDialogMode(null) });
          }}
          isPending={createReq.isPending || updateReq.isPending}
          error={(createReq.error as Error)?.message || (updateReq.error as Error)?.message}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete requirement"
          message={`Delete ${deleteTarget.title}?`}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => deleteReq.mutate(deleteTarget.id, {
            onSuccess: () => setDeleteTarget(null),
            onError: (e: any) => { setError(e.message); setDeleteTarget(null); },
          })}
          isPending={deleteReq.isPending}
        />
      )}
    </div>
  );
}
MODEOF

echo ""
echo "Bench Sales stage 1 written."
echo "NOW RUN:  pnpm db:migrate   (name it: bench_sales)"
echo "THEN:     pnpm db:seed      (adds vendors, clients, requirements + 3 new roles)"
