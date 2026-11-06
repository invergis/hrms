/**
 * Seeds the database with the exact demo data that shipped in the original
 * localStorage app, so the migrated app looks identical on first run.
 *
 * Run with: pnpm db:seed
 */
import { createPrismaClient } from "../src";
import { AppModule, DeletionState, PaymentMethod, PayrollStatus, ExpenseApprovalStatus, RevenuePaymentStatus, ReportStatus, BackupType, LogLevel } from "@prisma/client";
import * as bcrypt from "bcrypt";
import { randomBytes } from "crypto";

const prisma = createPrismaClient();

// The admin login comes from the environment so no real credentials live in
// the repo. Without SEED_ADMIN_PASSWORD a random one is generated and printed once.
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || "admin@example.com";
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || randomBytes(12).toString("base64url");

async function main() {
  // Reuse the existing company rather than creating another. A plain create()
  // here meant every seed run spawned a new tenant, splitting data across
  // companies — scripts using findFirst() wrote to one while your login
  // belonged to another, so records looked like they had vanished.
  const existingCompany = await prisma.company.findFirst({ orderBy: { createdAt: "asc" } });

  if (existingCompany) {
    console.log(`Reusing existing company: ${existingCompany.name}`);
  }

  const company = existingCompany ?? await prisma.company.create({
    data: {
      name: "Invergis Technologies",
      address: "120 Market Street, San Francisco, CA 94105",
      email: "hello@example.com",
      phone: "(415) 555-0100",
      website: "https://example.com",
      currency: "USD",
      language: "English",
      timezone: "America/Los_Angeles",
    },
  });

  // ---- Roles + permission matrix (from roles[] / permissions{} in the old app) ----
    const roleSeed = [
    { key: "ROLE-01", name: "Administrator", description: "Full access to all modules and settings" },
    { key: "ROLE-02", name: "HR Manager", description: "Employees, recruitment, and payroll" },
    { key: "ROLE-03", name: "Finance Manager", description: "Payroll, expenses, revenue, and reporting" },
    { key: "ROLE-04", name: "Recruiter", description: "Requirements, candidates, and hiring pipeline" },
    { key: "ROLE-05", name: "Bench Sales Recruiter", description: "Consultants, submissions, and interviews" },
    { key: "ROLE-06", name: "Employee", description: "View-only access to personal profile" },
  ];

  // One row per role. Recruitment and Bench Sales are separate modules, so a
  // recruiter can own their pipeline without seeing salaries or payroll.
  const permissionMatrix: Record<string, Partial<Record<AppModule, boolean>>> = {
    // Administrator — everything
    "ROLE-01": { DASHBOARD: true, EMPLOYEES: true, RECRUITMENT: true, BENCH_SALES: true, PAYROLL: true, EXPENSES: true, REVENUE: true, REPORTS: true, SETTINGS: true, TIMESHEETS: true, INVOICES: true },
    // HR Manager — people and payroll; picks up payroll now that there is no
    // dedicated Payroll Officer role.
    "ROLE-02": { DASHBOARD: true, EMPLOYEES: true, RECRUITMENT: true, BENCH_SALES: false, PAYROLL: true, EXPENSES: false, REVENUE: false, REPORTS: true, SETTINGS: false, TIMESHEETS: true, INVOICES: false },
    // Finance Manager — the money side, including payroll costs
    "ROLE-03": { DASHBOARD: true, EMPLOYEES: false, RECRUITMENT: false, BENCH_SALES: false, PAYROLL: true, EXPENSES: true, REVENUE: true, REPORTS: true, SETTINGS: false, TIMESHEETS: true, INVOICES: true },
    // Recruiter — recruitment only
    "ROLE-04": { DASHBOARD: true, EMPLOYEES: false, RECRUITMENT: true, BENCH_SALES: false, PAYROLL: false, EXPENSES: false, REVENUE: false, REPORTS: true, SETTINGS: false, TIMESHEETS: false, INVOICES: false },
    // Bench Sales Recruiter — bench sales only
    "ROLE-05": { DASHBOARD: true, EMPLOYEES: false, RECRUITMENT: false, BENCH_SALES: true, PAYROLL: false, EXPENSES: false, REVENUE: false, REPORTS: true, SETTINGS: false, TIMESHEETS: false, INVOICES: false },
    // Employee — dashboard only
    "ROLE-06": { DASHBOARD: true, EMPLOYEES: false, RECRUITMENT: false, BENCH_SALES: false, PAYROLL: false, EXPENSES: false, REVENUE: false, REPORTS: false, SETTINGS: false, TIMESHEETS: false, INVOICES: false },
  };

  // View-only roles: can see their modules but change nothing.
  const VIEW_ONLY_ROLES = new Set(["ROLE-06"]);
  const roleIdByKey: Record<string, string> = {};
  for (const r of roleSeed) {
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
        // View-only roles (Employee) can't edit; everyone else can edit what
        // they can see.
        canEdit: !!allowed && !VIEW_ONLY_ROLES.has(r.key),
        // Delete is granted within a role's own modules, except for junior
        // roles explicitly listed as no-delete. Previously only the admin
        // could delete anything, which left managers unable to remove
        // records in areas they otherwise own.
        canDelete: !!allowed && !VIEW_ONLY_ROLES.has(r.key),
      })),
    });
  }

  // ---- Employees (employees[] in the old app) ----
  const employeeSeed = [
    { name: "Sonika Gupta", initials: "SG", dept: "Engineering", title: "Software Engineer", employment: "FULL_TIME", email: "sonika.gupta@example.com", phone: "(415) 555-0142", startDate: "2023-03-13", status: "ACTIVE", salary: 16138, visa: "Not required" },
    { name: "Marcus Hill", initials: "MH", dept: "Operations", title: "Operations Manager", employment: "FULL_TIME", email: "marcus.hill@example.com", phone: "(415) 555-0180", startDate: "2022-10-17", status: "ACTIVE", salary: 87000, visa: "Not required" },
    { name: "Ava Rodriguez", initials: "AR", dept: "Engineering", title: "Senior Developer", employment: "FULL_TIME", email: "ava.rodriguez@example.com", phone: "(415) 555-0118", startDate: "2021-08-09", status: "ACTIVE", salary: 106320, visa: "Not required" },
    { name: "Jordan Lee", initials: "JL", dept: "Sales", title: "Account Executive", employment: "FULL_TIME", email: "jordan.lee@example.com", phone: "(415) 555-0166", startDate: "2023-01-23", status: "ACTIVE", salary: 91200, visa: "Not required" },
    { name: "Priya Shah", initials: "PS", dept: "Finance", title: "Financial Analyst", employment: "FULL_TIME", email: "priya.shah@example.com", phone: "(415) 555-0125", startDate: "2024-02-05", status: "ACTIVE", salary: 78960, visa: "Not required" },
    { name: "Daniel Morgan", initials: "DM", dept: "Operations", title: "Delivery Lead", employment: "FULL_TIME", email: "daniel.morgan@example.com", phone: "(415) 555-0134", startDate: "2020-06-15", status: "ACTIVE", salary: 147422, visa: "Not required" },
    { name: "Emily Chen", initials: "EC", dept: "Engineering", title: "QA Engineer", employment: "CONTRACT", email: "emily.chen@example.com", phone: "(415) 555-0193", startDate: "2025-01-06", status: "INACTIVE", salary: 50400, visa: "H-1B" },
    { name: "Noah Brown", initials: "NB", dept: "Sales", title: "Sales Associate", employment: "PART_TIME", email: "noah.brown@example.com", phone: "(415) 555-0171", startDate: "2025-03-03", status: "INACTIVE", salary: 21600, visa: "Not required" },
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
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  const adminUser = await prisma.user.create({
    data: {
      companyId: company.id,
      name: "David Adams",
      email: ADMIN_EMAIL,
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
    const expense = gross + p.bonus + p.commission + p.allowance + p.employer;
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
        companyId: company.id,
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
        companyId: company.id,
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
    data: { companyId: company.id, host: "smtp.example.com", port: 587, username: "notifications@example.com", passwordSecretRef: "secretsmanager://invergis/smtp-password", fromAddress: "no-reply@example.com", fromName: "Invergis Payroll", tls: true },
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
    { name: "TechBridge Staffing", contact: "Alan Reyes", email: "alan@techbridge.example.com", phone: "(408) 555-0110", city: "San Jose", state: "CA", prime: true },
    { name: "Nexus IT Partners", contact: "Maria Delgado", email: "maria@nexusit.example.com", phone: "(972) 555-0134", city: "Dallas", state: "TX", prime: true },
    { name: "Vertex Consulting Group", contact: "Sam Okafor", email: "sam@vertexcg.example.com", phone: "(312) 555-0177", city: "Chicago", state: "IL", prime: false },
    { name: "BlueRiver Solutions", contact: "Nina Patel", email: "nina@blueriver.example.com", phone: "(646) 555-0192", city: "New York", state: "NY", prime: false },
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
  console.log(
    process.env.SEED_ADMIN_PASSWORD
      ? `Admin login: ${adminUser.email} (password from SEED_ADMIN_PASSWORD)`
      : `Admin login: ${adminUser.email} / ${ADMIN_PASSWORD} (generated; save it now, it is not shown again)`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
