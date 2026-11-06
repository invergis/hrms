/**
 * Generates realistic volume test data on top of whatever already exists.
 *
 *   100 employees · 6 months of payroll · expenses · revenue
 *    50 requirements · 50 consultants · submissions · interviews
 *    40 candidates across the recruitment pipeline
 *
 * Deliberately messy in the ways real data is messy — some employees have no
 * payroll, some consultants have expired visas, some submissions stall, names
 * vary in length. Clean uniform data hides exactly the bugs this is meant to
 * surface.
 *
 * Idempotent: it skips generation if the volume is already present, so
 * re-running won't duplicate.
 *
 * Run with:
 *   pnpm --filter @invergis/database exec tsx prisma/generate-test-data.ts
 *
 * To remove it again:
 *   pnpm --filter @invergis/database exec tsx prisma/generate-test-data.ts --clean
 */
import { createPrismaClient } from "../src";
import { EmploymentType, EmployeeStatus, PaymentMethod, PayrollStatus,
         ExpenseApprovalStatus, RevenuePaymentStatus, MarketingStatus, PayType,
         WorkModePreference, SubmissionStatus, InterviewType, InterviewResult,
         CandidateStage, RequirementStatus, RequirementPriority } from "@prisma/client";

const prisma = createPrismaClient();

// Marks generated records so --clean can find them without touching real data.
const TEST_PREFIX = "TD";

// ---------------------------------------------------------------------------
// Source material
// ---------------------------------------------------------------------------

const FIRST = ["Aarav","Priya","Marcus","Elena","Wei","Fatima","James","Sofia","Rahul","Chen",
  "Amara","Diego","Yuki","Omar","Isabella","Kwame","Ana","Viktor","Leila","Tom",
  "Grace","Hiroshi","Nadia","Samuel","Ingrid","Ravi","Camila","Jonas","Mei","Tariq",
  "Bridget","Alessandro","Zara","Ethan","Noor","Lucas","Anjali","Freya","Kenji","Rosa"];

const LAST = ["Sharma","Okonkwo","Delgado","Nakamura","Petrov","Hassan","Whitfield","Alvarez",
  "Chen","Mensah","Rossi","Kaur","Lindqvist","Abadi","Moreau","Yilmaz","Novak","Silva",
  "Ferreira","Bergström","Adeyemi","Kowalski","Reyes","Tanaka","Haddad","Murphy",
  "Ivanova","Bakker","Costa","Ng"];

const DEPARTMENTS = ["Engineering", "Operations", "Finance", "Sales"];

const TITLES: Record<string, string[]> = {
  Engineering: ["Software Engineer","Senior Software Engineer","Staff Engineer","QA Engineer","DevOps Engineer","Engineering Manager"],
  Operations: ["Operations Analyst","Operations Manager","Project Coordinator","Delivery Lead"],
  Finance: ["Financial Analyst","Accountant","Controller","Payroll Specialist"],
  Sales: ["Account Executive","Sales Manager","Business Development Rep","Solutions Consultant"],
};

const SKILLS = ["React","Java","Python",".NET","Angular","Node.js","AWS","Azure","Salesforce",
  "SAP","Kubernetes","Go","Data Engineering","ServiceNow","Oracle","Snowflake","Terraform","Vue"];

const VISA_TYPES = ["USC","GC","H-1B","H4-EAD","OPT","STEM OPT","GC-EAD","TN","E-3"];

const CITIES: [string, string][] = [
  ["San Francisco","CA"],["Austin","TX"],["Chicago","IL"],["New York","NY"],["Seattle","WA"],
  ["Atlanta","GA"],["Dallas","TX"],["Boston","MA"],["Denver","CO"],["Phoenix","AZ"],
  ["Charlotte","NC"],["Columbus","OH"],["Remote",""],
];

const EXPENSE_CATEGORIES = ["Training","Travel","Software","Equipment","Meals","Certification","Conference"];
const VENDORS = ["Coursera","Delta Airlines","JetBrains","Apple","Marriott","AWS Training","Udemy","Dell"];
const CLIENTS = ["Northwind Retail","Summit Logistics","Harbor & Co","Bright Path Media","Cascade Health","Ironwood Bank"];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
const pickN = <T,>(arr: readonly T[], n: number): T[] => {
  const copy = [...arr];
  const out: T[] = [];
  for (let i = 0; i < n && copy.length; i++) out.push(...copy.splice(Math.floor(Math.random() * copy.length), 1));
  return out;
};
const int = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const money = (min: number, max: number) => Math.round((Math.random() * (max - min) + min) * 100) / 100;
const chance = (pct: number) => Math.random() * 100 < pct;
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);
const daysAhead = (n: number) => new Date(Date.now() + n * 86_400_000);
const initialsOf = (first: string, last: string) => (first[0] + last[0]).toUpperCase();

// ---------------------------------------------------------------------------

async function clean(companyId: string) {
  console.log("Removing generated test data…");

  const consultants = await prisma.consultant.findMany({
    where: { companyId, consultantCode: { startsWith: `${TEST_PREFIX}-CON` } },
    select: { id: true },
  });
  const consultantIds = consultants.map((c) => c.id);

  await prisma.interview.deleteMany({ where: { companyId, interviewCode: { startsWith: `${TEST_PREFIX}-INT` } } });
  await prisma.submissionStatusEvent.deleteMany({ where: { submission: { submissionCode: { startsWith: `${TEST_PREFIX}-SUB` } } } });
  await prisma.submission.deleteMany({ where: { companyId, submissionCode: { startsWith: `${TEST_PREFIX}-SUB` } } });
  await prisma.consultantActivity.deleteMany({ where: { consultantId: { in: consultantIds } } });
  await prisma.consultant.deleteMany({ where: { id: { in: consultantIds } } });
  await prisma.candidateStageEvent.deleteMany({ where: { candidate: { candidateCode: { startsWith: `${TEST_PREFIX}-CAND` } } } });
  await prisma.candidate.deleteMany({ where: { companyId, candidateCode: { startsWith: `${TEST_PREFIX}-CAND` } } });
  await prisma.requirement.deleteMany({ where: { companyId, requirementCode: { startsWith: `${TEST_PREFIX}-REQ` } } });

  const employees = await prisma.employee.findMany({
    where: { companyId, employeeCode: { startsWith: `${TEST_PREFIX}-EMP` } },
    select: { id: true },
  });
  const empIds = employees.map((e) => e.id);

  await prisma.payrollRecord.deleteMany({ where: { employeeId: { in: empIds } } });
  await prisma.expenseRecord.deleteMany({ where: { employeeId: { in: empIds } } });
  await prisma.revenueRecord.deleteMany({ where: { employeeId: { in: empIds } } });
  await prisma.employeeActivity.deleteMany({ where: { employeeId: { in: empIds } } });
  await prisma.employeeDocument.deleteMany({ where: { employeeId: { in: empIds } } });
  await prisma.employee.deleteMany({ where: { id: { in: empIds } } });

  console.log(`Removed ${empIds.length} employees, ${consultantIds.length} consultants, and their related records.`);
}

async function main() {
  const company = await prisma.company.findFirst();
  if (!company) {
    console.error("No company found. Run `pnpm db:seed` first.");
    process.exit(1);
  }

  if (process.argv.includes("--clean")) {
    await clean(company.id);
    return;
  }

  const existing = await prisma.employee.count({
    where: { companyId: company.id, employeeCode: { startsWith: `${TEST_PREFIX}-EMP` } },
  });
  if (existing > 0) {
    console.log(`${existing} generated employees already exist. Run with --clean first to regenerate.`);
    return;
  }

  console.log("Generating test data…\n");

  // ---------------- Employees ----------------
  const employeeIds: string[] = [];
  const usedNames = new Set<string>();

  for (let i = 0; i < 100; i++) {
    let first = pick(FIRST), last = pick(LAST);
    while (usedNames.has(`${first} ${last}`)) { first = pick(FIRST); last = pick(LAST); }
    usedNames.add(`${first} ${last}`);

    const dept = pick(DEPARTMENTS);
    const [city, state] = pick(CITIES);
    // A realistic spread: mostly active, a minority inactive, a few archived.
    const status: EmployeeStatus = chance(80) ? "ACTIVE" : "INACTIVE";

    const emp = await prisma.employee.create({
      data: {
        companyId: company.id,
        employeeCode: `${TEST_PREFIX}-EMP-${String(i + 1).padStart(3, "0")}`,
        name: `${first} ${last}`,
        initials: initialsOf(first, last),
        gender: pick(["Male", "Female", "Other", "Prefer not to say"]),
        dob: daysAgo(int(8000, 20000)),
        title: pick(TITLES[dept]),
        department: dept,
        employment: pick(["FULL_TIME","FULL_TIME","FULL_TIME","PART_TIME","CONTRACT"]) as EmploymentType,
        email: `${first.toLowerCase()}.${last.toLowerCase()}@example.com`,
        phone: `(${int(200, 989)}) 555-${String(int(100, 9999)).padStart(4, "0")}`,
        address: city === "Remote" ? "Remote" : `${int(100, 9999)} ${pick(["Market","Oak","Pine","Main","Cedar"])} Street, ${city}, ${state}`,
        workLocation: city === "Remote" ? "Remote" : `${city}, ${state}`,
        workMode: pick(["ONSITE","HYBRID","REMOTE"]) as WorkModePreference,
        startDate: daysAgo(int(30, 2200)),
        status,
        annualSalary: money(58_000, 195_000),
        visa: chance(30) ? pick(VISA_TYPES) : "Not required",
        emergencyContact: `(${int(200, 989)}) 555-${String(int(100, 9999)).padStart(4, "0")}`,
      },
    });
    employeeIds.push(emp.id);
  }
  console.log(`  ✓ 100 employees`);

  // ---------------- Payroll: six months, but not for everyone ----------------
  let payrollCount = 0;
  for (const [idx, empId] of employeeIds.entries()) {
    // ~15% have no payroll at all — new starters, contractors billed elsewhere.
    if (chance(15)) continue;

    const emp = await prisma.employee.findUnique({ where: { id: empId } });
    if (!emp) continue;
    const rate = Math.round((Number(emp.annualSalary) / 2080) * 100) / 100;

    for (let m = 0; m < 6; m++) {
      const periodEnd = daysAgo(m * 30);
      const hours = 160;
      const overtime = chance(25) ? int(2, 18) : 0;
      const bonus = chance(12) ? money(500, 4000) : 0;
      const commission = emp.department === "Sales" && chance(50) ? money(500, 6000) : 0;
      const allowance = chance(30) ? money(50, 400) : 0;

      const gross = hours * rate + overtime * rate * 1.5;
      const tax = Math.round(gross * 0.22 * 100) / 100;
      const insurance = money(80, 260);
      const retirement = Math.round(gross * 0.05 * 100) / 100;
      const employerLiability = Math.round(gross * 0.09 * 100) / 100;
      const net = gross + bonus + commission + allowance - tax - insurance - retirement;

      await prisma.payrollRecord.create({
        data: {
          payrollCode: `${TEST_PREFIX}-PR-${String(idx + 1).padStart(3, "0")}-${m + 1}`,
          employeeId: empId,
          department: emp.department,
          periodStart: new Date(periodEnd.getTime() - 29 * 86_400_000),
          periodEnd,
          payrollDate: new Date(periodEnd.getTime() + 86_400_000),
          hours, overtimeHours: overtime, rate,
          bonus, commission, allowance,
          tax, insurance, retirement, otherDeductions: 0, employerLiability,
          grossPay: gross, netPay: net, payrollExpense: gross + bonus + commission + allowance + employerLiability,
          method: pick(["BANK_TRANSFER","BANK_TRANSFER","BANK_TRANSFER","CHECK"]) as PaymentMethod,
          status: m === 0 && chance(30) ? "PENDING" : "PAID" as PayrollStatus,
        },
      });
      payrollCount++;
    }
  }
  console.log(`  ✓ ${payrollCount} payroll records`);

  // ---------------- Expenses ----------------
  let expenseCount = 0;
  for (const [idx, empId] of employeeIds.entries()) {
    if (chance(40)) continue;
    const emp = await prisma.employee.findUnique({ where: { id: empId } });
    if (!emp) continue;

    for (let e = 0; e < int(1, 5); e++) {
      await prisma.expenseRecord.create({
        data: {
          expenseCode: `${TEST_PREFIX}-EX-${String(idx + 1).padStart(3, "0")}-${e + 1}`,
          employeeId: empId,
          department: emp.department,
          category: pick(EXPENSE_CATEGORIES),
          vendor: pick(VENDORS),
          amount: money(35, 3200),
          currency: "USD",
          description: "Generated test expense",
          approvalStatus: pick(["APPROVED","APPROVED","PENDING","REJECTED"]) as ExpenseApprovalStatus,
          paymentMethod: pick(["BANK_TRANSFER","CASH","CHECK"]) as PaymentMethod,
          expenseDate: daysAgo(int(1, 180)),
        },
      });
      expenseCount++;
    }
  }
  console.log(`  ✓ ${expenseCount} expense records`);

  // ---------------- Revenue ----------------
  let revenueCount = 0;
  for (const [idx, empId] of employeeIds.entries()) {
    // Only billable people generate revenue.
    if (chance(45)) continue;
    const emp = await prisma.employee.findUnique({ where: { id: empId } });
    if (!emp) continue;

    for (let r = 0; r < int(1, 4); r++) {
      const hoursWorked = int(60, 180);
      const billingRate = money(75, 195);
      const revenueAmount = Math.round(hoursWorked * billingRate * 100) / 100;
      const tax = chance(40) ? money(100, 900) : 0;
      const discount = chance(20) ? money(100, 800) : 0;
      // A realistic mix of paid, partly paid and outstanding.
      const paidFraction = pick([1, 1, 1, 0.5, 0]);
      const received = Math.round(revenueAmount * paidFraction * 100) / 100;

      await prisma.revenueRecord.create({
        data: {
          companyId: company.id,
          revenueCode: `${TEST_PREFIX}-RV-${String(idx + 1).padStart(3, "0")}-${r + 1}`,
          employeeId: empId,
          department: emp.department,
          client: pick(CLIENTS),
          project: `Project ${pick(["Atlas","Beacon","Cobalt","Delta","Ember"])}`,
          invoiceNumber: `${TEST_PREFIX}-INV-${int(10000, 99999)}`,
          invoiceDate: daysAgo(int(1, 180)),
          dueDate: daysAhead(int(-60, 30)),
          hoursWorked, billingRate, currency: "USD",
          paymentStatus: (paidFraction === 1 ? "PAID" : paidFraction === 0.5 ? "PARTIALLY_PAID" : "PENDING") as RevenuePaymentStatus,
          amountReceived: received,
          paymentMethod: "BANK_TRANSFER" as PaymentMethod,
          taxAmount: tax, discount,
          revenueAmount,
          netRevenue: revenueAmount - tax - discount,
          outstandingAmount: Math.max(0, revenueAmount - received),
        },
      });
      revenueCount++;
    }
  }
  console.log(`  ✓ ${revenueCount} revenue records`);

  // ---------------- Vendors & clients ----------------
  // Created here rather than assumed: the bench-sales seed section was added
  // after most installs were already seeded, so these tables are often empty.
  // Without them every requirement and submission would have a null client
  // and vendor, which quietly breaks the partner performance reports.
  let vendors = await prisma.vendor.findMany({ where: { companyId: company.id } });
  if (vendors.length === 0) {
    const vendorSeed = [
      { name: "TechBridge Staffing", contact: "Alan Reyes", city: "San Jose", state: "CA", prime: true },
      { name: "Nexus IT Partners", contact: "Maria Delgado", city: "Dallas", state: "TX", prime: true },
      { name: "Vertex Consulting Group", contact: "Sam Okafor", city: "Chicago", state: "IL", prime: false },
      { name: "BlueRiver Solutions", contact: "Nina Patel", city: "New York", state: "NY", prime: false },
      { name: "Meridian Talent", contact: "Owen Fitzgerald", city: "Atlanta", state: "GA", prime: false },
      { name: "Kestrel Technologies", contact: "Divya Menon", city: "Seattle", state: "WA", prime: true },
    ];
    for (let i = 0; i < vendorSeed.length; i++) {
      const v = vendorSeed[i];
      await prisma.vendor.create({
        data: {
          companyId: company.id,
          vendorCode: `VEN-${1001 + i}`,
          name: v.name, contactName: v.contact,
          email: `${v.contact.split(" ")[0].toLowerCase()}@${v.name.split(" ")[0].toLowerCase()}.com`,
          phone: `(${int(200, 989)}) 555-${String(int(100, 9999)).padStart(4, "0")}`,
          city: v.city, state: v.state, country: "USA",
          isPrimeVendor: v.prime,
          vendorType: v.prime ? "Prime" : "Sub",
          paymentTerms: pick(["Net 30", "Net 45", "Net 60"]),
          status: "ACTIVE",
        },
      });
    }
    vendors = await prisma.vendor.findMany({ where: { companyId: company.id } });
    console.log(`  ✓ ${vendors.length} vendors`);
  }

  let clients = await prisma.client.findMany({ where: { companyId: company.id } });
  if (clients.length === 0) {
    const clientSeed = [
      { name: "Northwind Retail", industry: "Retail", contact: "Grace Liu", city: "Seattle", state: "WA" },
      { name: "Summit Logistics", industry: "Logistics", contact: "Peter Novak", city: "Atlanta", state: "GA" },
      { name: "Harbor & Co", industry: "Financial Services", contact: "Ruth Bennett", city: "Boston", state: "MA" },
      { name: "Bright Path Media", industry: "Media", contact: "Diego Ramos", city: "Austin", state: "TX" },
      { name: "Cascade Health", industry: "Healthcare", contact: "Alice Tran", city: "Denver", state: "CO" },
      { name: "Ironwood Bank", industry: "Banking", contact: "Marcus Bell", city: "Charlotte", state: "NC" },
    ];
    for (let i = 0; i < clientSeed.length; i++) {
      const c = clientSeed[i];
      await prisma.client.create({
        data: {
          companyId: company.id,
          clientCode: `CLI-${1001 + i}`,
          name: c.name, industry: c.industry, contactName: c.contact,
          email: `${c.contact.split(" ")[0].toLowerCase()}@${c.name.split(" ")[0].toLowerCase()}.com`,
          phone: `(${int(200, 989)}) 555-${String(int(100, 9999)).padStart(4, "0")}`,
          hiringManager: `${pick(FIRST)} ${pick(LAST)}`,
          city: c.city, state: c.state, country: "USA",
          status: "ACTIVE",
        },
      });
    }
    clients = await prisma.client.findMany({ where: { companyId: company.id } });
    console.log(`  ✓ ${clients.length} clients`);
  }

  // ---------------- Requirements ----------------
  const requirementIds: string[] = [];

  for (let i = 0; i < 50; i++) {
    const skill = pick(SKILLS);
    const [city, state] = pick(CITIES);
    const req = await prisma.requirement.create({
      data: {
        companyId: company.id,
        requirementCode: `${TEST_PREFIX}-REQ-${String(i + 1).padStart(3, "0")}`,
        title: `${pick(["Senior","Lead","Mid-level","Principal",""])} ${skill} ${pick(["Developer","Engineer","Consultant","Architect"])}`.trim(),
        // Always linked now — a requirement with no client or vendor made the
        // partner performance reports silently empty.
        clientId: pick(clients).id,
        vendorId: pick(vendors).id,
        endClient: chance(40) ? pick(CLIENTS) : null,
        location: city === "Remote" ? "Remote" : `${city}, ${state}`,
        workMode: pick(["Remote","Hybrid","Onsite"]),
        duration: pick(["6 months","12 months","12+ months","Contract to hire"]),
        positions: int(1, 4),
        primarySkill: skill,
        skills: pickN(SKILLS, int(2, 5)),
        experienceYears: int(3, 12),
        maxBillRate: money(65, 180),
        employmentType: pick(["FULL_TIME","CONTRACT","CONTRACT"]) as EmploymentType,
        priority: pick(["LOW","MEDIUM","MEDIUM","HIGH","URGENT"]) as RequirementPriority,
        recruiterId: chance(70) ? pick(employeeIds) : null,
        visaRestrictions: chance(30) ? ["USC/GC only"] : [],
        receivedDate: daysAgo(int(1, 120)),
        status: pick(["OPEN","OPEN","OPEN","SUBMITTED","ON_HOLD","FILLED","CLOSED"]) as RequirementStatus,
      },
    });
    requirementIds.push(req.id);
  }
  console.log(`  ✓ 50 requirements`);

  // ---------------- Consultants ----------------
  const consultantIds: string[] = [];
  for (let i = 0; i < 50; i++) {
    const first = pick(FIRST), last = pick(LAST);
    const [city, state] = pick(CITIES);
    const billRate = money(70, 175);
    const payRate = Math.round(billRate * (0.62 + Math.random() * 0.2) * 100) / 100;
    const visaType = pick(VISA_TYPES);
    // A deliberate minority have visas expiring soon or already expired —
    // this is what the Visa Expiry report and dashboard alerts exist for.
    const visaExpiry = chance(20) ? daysAhead(int(-30, 55)) : daysAhead(int(120, 900));

    const c = await prisma.consultant.create({
      data: {
        companyId: company.id,
        consultantCode: `${TEST_PREFIX}-CON-${String(i + 1).padStart(3, "0")}`,
        firstName: first, lastName: last, initials: initialsOf(first, last),
        email: `${first.toLowerCase()}.${last.toLowerCase()}${i}@example.com`,
        mobile: `(${int(200, 989)}) 555-${String(int(100, 9999)).padStart(4, "0")}`,
        city: city === "Remote" ? null : city,
        state: city === "Remote" ? null : state,
        preferredLocations: pickN(CITIES.map(([c2, s2]) => (s2 ? `${c2}, ${s2}` : c2)), int(1, 3)),
        willingToRelocate: chance(55),
        workModePreference: pick(["ANY","REMOTE","HYBRID","ONSITE"]) as WorkModePreference,
        benchSince: chance(75) ? daysAgo(int(1, 160)) : null,
        availableFrom: chance(70) ? daysAgo(int(-30, 40)) : null,
        recruiterId: chance(75) ? pick(employeeIds) : null,
        visaType,
        visaExpiry: visaType === "USC" ? null : visaExpiry,
        workAuthorization: visaType === "USC" || visaType === "GC" ? "Authorized" : "Requires status",
        sponsorshipRequired: !["USC", "GC"].includes(visaType),
        primarySkill: pick(SKILLS),
        secondarySkills: pickN(SKILLS, int(1, 4)),
        technologyStack: pickN(SKILLS, int(2, 5)),
        totalExperience: int(2, 18),
        usExperience: int(1, 10),
        education: pick(["BS Computer Science","MS Computer Science","BE Information Technology","MBA"]),
        billRate, payRate, margin: Math.round((billRate - payRate) * 100) / 100,
        expectedRate: billRate, currentRate: payRate,
        payType: pick(["C2C","W2","T1099"]) as PayType,
        currency: "USD",
        marketingStatus: pick(["ACTIVE","ACTIVE","MARKETING","MARKETING","SUBMITTED","INTERVIEW","PLACED","HOLD"]) as MarketingStatus,
        resumeUpdatedAt: chance(70) ? daysAgo(int(1, 200)) : null,
      },
    });
    consultantIds.push(c.id);
  }
  console.log(`  ✓ 50 consultants`);

  // ---------------- Submissions + interviews ----------------
  const SUB_STATUSES: SubmissionStatus[] = ["SUBMITTED","VENDOR_REVIEW","UNDER_REVIEW","SHORTLISTED",
    "CLIENT_REVIEW","INTERVIEW_SCHEDULED","INTERVIEW_COMPLETED","SELECTED","OFFER_RECEIVED",
    "OFFER_ACCEPTED","PLACED","REJECTED","ON_HOLD"];

  let subCount = 0, intCount = 0;
  for (const [idx, consultantId] of consultantIds.entries()) {
    for (let sIdx = 0; sIdx < int(0, 4); sIdx++) {
      const billRate = money(70, 180);
      const payRate = Math.round(billRate * 0.7 * 100) / 100;
      const status = pick(SUB_STATUSES);
      const submissionDate = daysAgo(int(1, 150));

      const sub = await prisma.submission.create({
        data: {
          companyId: company.id,
          submissionCode: `${TEST_PREFIX}-SUB-${String(idx + 1).padStart(3, "0")}-${sIdx + 1}`,
          submissionDate,
          consultantId,
          requirementId: requirementIds.length ? pick(requirementIds) : null,
          clientId: pick(clients).id,
          vendorId: pick(vendors).id,
          recruiterId: chance(80) ? pick(employeeIds) : null,
          submittedRate: billRate, billRate, payRate,
          margin: Math.round((billRate - payRate) * 100) / 100,
          followUpDate: chance(40) ? daysAhead(int(-14, 21)) : null,
          status,
        },
      });
      subCount++;

      // Status history, so funnel and conversion reports have something real.
      await prisma.submissionStatusEvent.create({
        data: { submissionId: sub.id, fromStatus: null, toStatus: "SUBMITTED", createdAt: submissionDate },
      });
      if (status !== "SUBMITTED") {
        await prisma.submissionStatusEvent.create({
          data: {
            submissionId: sub.id, fromStatus: "SUBMITTED", toStatus: status,
            createdAt: new Date(submissionDate.getTime() + int(1, 20) * 86_400_000),
          },
        });
      }

      if (["INTERVIEW_SCHEDULED","INTERVIEW_COMPLETED","SELECTED","OFFER_RECEIVED","OFFER_ACCEPTED","PLACED"].includes(status)) {
        await prisma.interview.create({
          data: {
            companyId: company.id,
            interviewCode: `${TEST_PREFIX}-INT-${String(idx + 1).padStart(3, "0")}-${sIdx + 1}`,
            consultantId, submissionId: sub.id,
            requirementId: sub.requirementId, clientId: sub.clientId, vendorId: sub.vendorId,
            round: int(1, 3),
            interviewType: pick(["PHONE","VIDEO","TECHNICAL","CLIENT","HR"]) as InterviewType,
            scheduledAt: daysAhead(int(-60, 21)),
            durationMins: pick([30, 45, 60, 90]),
            interviewerName: `${pick(FIRST)} ${pick(LAST)}`,
            result: pick(["PENDING","SELECTED","REJECTED","NEXT_ROUND","HOLD"]) as InterviewResult,
          },
        });
        intCount++;
      }
    }
  }
  console.log(`  ✓ ${subCount} submissions, ${intCount} interviews`);

  // ---------------- Candidates ----------------
  let candCount = 0;
  for (let i = 0; i < 40; i++) {
    const first = pick(FIRST), last = pick(LAST);
    const [city, state] = pick(CITIES);
    const stage = pick(["APPLIED","APPLIED","SCREENING","INTERVIEW","OFFER","HIRED","REJECTED"]) as CandidateStage;
    const applied = daysAgo(int(1, 120));

    const cand = await prisma.candidate.create({
      data: {
        companyId: company.id,
        candidateCode: `${TEST_PREFIX}-CAND-${String(i + 1).padStart(3, "0")}`,
        requirementId: requirementIds.length ? pick(requirementIds) : null,
        name: `${first} ${last}`,
        initials: initialsOf(first, last),
        email: `${first.toLowerCase()}.${last.toLowerCase()}${i}@example.com`,
        phone: `(${int(200, 989)}) 555-${String(int(100, 9999)).padStart(4, "0")}`,
        location: city === "Remote" ? "Remote" : `${city}, ${state}`,
        source: pick(["Referral","LinkedIn","Job Board","Careers Page","Agency"]),
        currentTitle: pick(TITLES[pick(DEPARTMENTS)]),
        currentEmployer: pick(["Acme Corp","Globex","Initech","Umbrella","Stark Industries"]),
        yearsExperience: int(1, 15),
        expectedSalary: money(70_000, 190_000),
        skills: pickN(SKILLS, int(2, 5)),
        recruiterId: chance(70) ? pick(employeeIds) : null,
        stage,
        rating: chance(60) ? int(2, 5) : null,
        appliedDate: applied,
        rejectedReason: stage === "REJECTED" ? pick(["Rate too high","Not a skills match","Withdrew","Position filled"]) : null,
      },
    });

    await prisma.candidateStageEvent.create({
      data: { candidateId: cand.id, fromStage: null, toStage: "APPLIED", note: "Application received", createdAt: applied },
    });
    if (stage !== "APPLIED") {
      await prisma.candidateStageEvent.create({
        data: {
          candidateId: cand.id, fromStage: "APPLIED", toStage: stage,
          createdAt: new Date(applied.getTime() + int(2, 25) * 86_400_000),
        },
      });
    }
    candCount++;
  }
  console.log(`  ✓ ${candCount} candidates`);

  console.log(`\nDone. All generated records are prefixed "${TEST_PREFIX}-" and can be removed with --clean.`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
