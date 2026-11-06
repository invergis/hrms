"use client";

/**
 * Builds an API payload from form state.
 *
 * Two problems this solves, both of which break every edit dialog:
 *
 *  1. Dialogs are seeded from the API response, so form state carries fields
 *     the DTO rejects outright — id, companyId, createdAt, updatedAt, and
 *     nested relations like `employee` or `requirement`.
 *  2. Prisma serializes Decimal columns to JSON strings, so a rate arrives as
 *     "85.50" and fails @IsNumber().
 *
 * The specs below are allow-lists taken from the DTOs. An allow-list is
 * deliberate: a deny-list silently leaks any read-only field added later.
 */
export function buildPayload<T extends Record<string, any>>(
  values: T,
  spec: { fields: string[]; numbers?: string[]; nullable?: string[] },
): Record<string, any> {
  const { fields, numbers = [], nullable = [] } = spec;
  const out: Record<string, any> = {};

  for (const key of fields) {
    if (!(key in values)) continue;
    const raw = values[key];

    if (numbers.includes(key)) {
      // Empty means "not set" for an optional number, not zero — sending 0
      // would silently overwrite a real value with a wrong one.
      if (raw === "" || raw === null || raw === undefined) {
        if (nullable.includes(key)) { out[key] = null; continue; }
        out[key] = 0;
        continue;
      }
      const n = Number(raw);
      out[key] = Number.isFinite(n) ? n : 0;
      continue;
    }

    if (nullable.includes(key)) {
      out[key] = raw === "" || raw === undefined ? null : raw;
      continue;
    }

    out[key] = raw;
  }

  return out;
}

// ---------------------------------------------------------------------------
// Specs, mirroring each DTO
// ---------------------------------------------------------------------------

export const CANDIDATE_PAYLOAD = {
  fields: [
    "candidateCode", "requirementId", "name", "email", "phone", "location", "source",
    "currentTitle", "currentEmployer", "yearsExperience", "expectedSalary", "currentSalary",
    "noticePeriod", "linkedinUrl", "portfolioUrl", "notes", "rating", "skills", "tags",
    "visaStatus", "workAuthorized", "recruiterId", "stage", "resumeS3Key", "resumeFileName",
  ],
  numbers: ["yearsExperience", "expectedSalary", "currentSalary", "rating"],
  nullable: ["recruiterId", "rating", "notes", "email", "phone"],
};

export const CONSULTANT_PAYLOAD = {
  fields: [
    "consultantCode", "firstName", "lastName", "dob", "gender", "email", "mobile",
    "alternatePhone", "linkedinUrl", "address", "city", "state", "zipCode",
    "preferredLocations", "willingToRelocate", "workModePreference",
    "employmentStatus", "benchSince", "availableFrom", "recruiterId", "accountManagerId",
    "currentEmployer", "currentClientId", "currentVendorId", "currentProject",
    "projectEndDate", "lastWorkingDate", "employmentNotes",
    "visaType", "visaNumber", "visaExpiry", "passportNumber", "passportExpiry",
    "i94Expiry", "eadExpiry", "optExpiry", "stemOptExpiry", "h1bValidity", "priorityDate",
    "workAuthorization", "sponsorshipRequired",
    "primarySkill", "secondarySkills", "technologyStack", "totalExperience", "usExperience",
    "domainExperience", "education", "preferredRoles",
    "currentRate", "expectedRate", "minimumRate", "payType", "currency", "billRate", "payRate",
    "marketingStatus", "resumeUpdatedAt",
  ],
  numbers: ["totalExperience", "usExperience", "currentRate", "expectedRate", "minimumRate", "billRate", "payRate"],
  nullable: ["recruiterId", "accountManagerId", "currentClientId", "currentVendorId"],
};

export const VENDOR_PAYLOAD = {
  fields: [
    "vendorCode", "name", "contactName", "email", "phone", "website", "address",
    "city", "state", "country", "taxId", "paymentTerms", "isPrimeVendor",
    "vendorType", "agreementStart", "agreementEnd", "preferredTechnologies",
    "status", "notes",
  ],
  numbers: [],
  nullable: [],
};

export const REQUIREMENT_PAYLOAD = {
  fields: [
    "requirementCode", "title", "vendorId", "location", "workMode", "duration",
    "positions", "primarySkill", "skills", "experienceYears", "maxBillRate",
    "visaRestrictions", "description", "receivedDate", "closingDate", "status",
    "endClient", "employmentType", "priority", "recruiterId",
  ],
  numbers: ["positions", "experienceYears", "maxBillRate"],
  nullable: ["vendorId", "recruiterId"],
};

export const SUBMISSION_PAYLOAD = {
  fields: [
    "submissionCode", "submissionDate", "consultantId", "requirementId", "requirementTitle",
    "clientId", "clientName", "vendorId", "vendorName", "primeVendorId", "recruiterId",
    "submittedRate", "billRate", "payRate",
    "submissionEmail", "notes", "followUpDate", "status",
  ],
  numbers: ["submittedRate", "billRate", "payRate"],
  nullable: [
    "requirementId", "requirementTitle", "clientId", "clientName", "vendorId", "vendorName",
    "primeVendorId", "recruiterId", "followUpDate",
  ],
};

export const INTERVIEW_PAYLOAD = {
  fields: [
    "interviewCode", "consultantId", "submissionId", "requirementId", "vendorId", "vendorName",
    "clientId", "clientName",
    "round", "interviewType", "timeZone", "scheduledAt", "durationMins",
    "interviewerName", "meetingLink", "feedback", "result", "recruiterNotes", "nextRoundDate",
  ],
  numbers: ["round", "durationMins"],
  nullable: ["submissionId", "requirementId", "vendorId", "vendorName", "clientId", "clientName", "nextRoundDate"],
};

export const EXPENSE_PAYLOAD = {
  fields: [
    "expenseCode", "employeeId", "department", "category", "vendor", "amount", "currency",
    "approvalStatus", "paymentMethod", "expenseDate", "project", "client",
    "description", "notes", "receiptS3Key",
  ],
  numbers: ["amount"],
  nullable: ["employeeId"],
};

export const TIMESHEET_PAYLOAD = {
  fields: ["employeeId", "vendorId", "workDate", "hours", "source", "notes"],
  numbers: ["hours"],
  nullable: ["notes"],
};

export const REVENUE_PAYLOAD = {
  fields: [
    "revenueCode", "employeeId", "department", "client", "project", "invoiceNumber",
    "invoiceDate", "dueDate", "hoursWorked", "billingRate", "currency", "paymentStatus",
    "receivedDate", "amountReceived", "paymentMethod", "taxAmount", "discount",
    "description", "notes",
  ],
  numbers: ["hoursWorked", "billingRate", "amountReceived", "taxAmount", "discount"],
  nullable: ["project", "dueDate", "receivedDate", "paymentMethod", "description", "notes"],
};

export const PAYROLL_PAYLOAD = {
  fields: [
    "payrollCode", "employeeId", "department", "periodStart", "periodEnd", "payrollDate",
    "hours", "overtimeHours", "rate", "bonus", "commission", "allowance",
    "tax", "insurance", "retirement", "otherDeductions", "employerLiability", "otherEmployerCosts",
    "method", "checkNumber", "bankRef", "status", "notes",
  ],
  numbers: [
    "hours", "overtimeHours", "rate", "bonus", "commission", "allowance",
    "tax", "insurance", "retirement", "otherDeductions", "employerLiability", "otherEmployerCosts",
  ],
  nullable: ["checkNumber", "bankRef", "notes"],
};

/** Monthly timesheet (UpsertTimesheetDto). */
export const PERIOD_TIMESHEET_PAYLOAD = {
  fields: [
    "personType", "personId", "periodDate", "vendorName",
    "regularHours", "overtimeHours", "ptoHours", "holidayHours",
    "billRate", "payRate", "notes", "submit", "overrideJoiningDate", "overrideReason",
  ],
  numbers: ["regularHours", "overtimeHours", "ptoHours", "holidayHours", "billRate", "payRate"],
};
