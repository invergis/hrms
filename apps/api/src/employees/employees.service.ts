import { FINALIZED_PAYROLL, OPERATING_EXPENSE } from "../payroll/payroll.calc";
import { employeeCashSurplus, fromCents, inRange, parseRange, receivedCents, toCents } from "../common/cash-surplus";
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { EncryptionService } from "../common/crypto/encryption.service";
import { UpsertEmployeeDto, DeleteEmployeeDto } from "./dto/employee.dto";
import { DeletionState, Prisma } from "@prisma/client";
import { describeEmployeeChanges } from "./employee-changes";

export interface ListEmployeesQuery {
  search?: string;
  department?: string;
  employment?: string;
  /** ACTIVE / INACTIVE, or DELETED for removed employees only. */
  status?: string;
  includeDeleted?: boolean;
  sortBy?: "name" | "title" | "department" | "startDate" | "profit";
  sortDir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

@Injectable()
export class EmployeesService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
    private encryption: EncryptionService,
  ) {}

  /** Search + department/status filter + sort + pagination — same shape as
   *  the old app's filterEmployees()/renderEmployees(). */
  async list(companyId: string, query: ListEmployeesQuery) {
    const { search, department, employment, status, includeDeleted, sortBy = "name", sortDir = "asc", page = 1, pageSize = 20 } = query;
    const deletedOnly = status === "DELETED";

    const where: Prisma.EmployeeWhereInput = {
      companyId,
      ...(deletedOnly ? { deleted: { not: DeletionState.NONE } } : includeDeleted ? {} : { deleted: DeletionState.NONE }),
      ...(department ? { department } : {}),
      ...(employment ? { employment: employment as any } : {}),
      ...(status && !deletedOnly ? { status: status as any } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { title: { contains: search, mode: "insensitive" } },
              { department: { contains: search, mode: "insensitive" } },
              { employeeCode: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
              { workLocation: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    // Active employees always come first, then inactive, then deleted — enums
    // sort in declaration order, so ascending gives exactly that.
    const groupOrder: Prisma.EmployeeOrderByWithRelationInput[] = [{ deleted: "asc" }, { status: "asc" }];
    const orderBy: Prisma.EmployeeOrderByWithRelationInput[] = [
      ...groupOrder,
      sortBy === "department" ? { department: sortDir }
      : sortBy === "title" ? { title: sortDir }
      : sortBy === "startDate" ? { startDate: sortDir }
      : { name: sortDir },
    ];
    // "profit" sort is computed in-memory below since it's derived from related records, not a column.

    const [total, employees] = await Promise.all([
      this.prisma.client.employee.count({ where }),
      this.prisma.client.employee.findMany({
        where,
        orderBy,
        skip: sortBy === "profit" ? undefined : (page - 1) * pageSize,
        take: sortBy === "profit" ? undefined : pageSize,
        include: { payrollRecords: { where: FINALIZED_PAYROLL }, expenseRecords: { where: OPERATING_EXPENSE }, revenueRecords: true },
      }),
    ]);

    let items = employees.map((e) => {
      const payrollCost = e.payrollRecords.reduce((s, p) => s + Number(p.payrollExpense), 0);
      const expenseCost = e.expenseRecords.reduce((s, x) => s + Number(x.amount), 0);
      const revenue = e.revenueRecords.reduce((s, r) => s + Number(r.revenueAmount), 0);
      const profit = revenue - payrollCost - expenseCost;
      const margin = revenue ? (profit / revenue) * 100 : 0;
      // Revenue is the invoiced amount; payments are what clients have paid.
      const invoiceTotal = revenue;
      const paymentsReceived = e.revenueRecords.reduce((s, r) => s + Number(r.amountReceived), 0);
      const { payrollRecords, expenseRecords, revenueRecords, ssn, ...rest } = e;
      return { ...rest, payrollCost, expenseCost, revenue, profit, margin, invoiceTotal, paymentsReceived };
    });

    if (sortBy === "profit") {
      const rank = (e: (typeof items)[number]) => (e.deleted !== DeletionState.NONE ? 2 : e.status === "ACTIVE" ? 0 : 1);
      items = items.sort((a, b) => rank(a) - rank(b) || (sortDir === "asc" ? a.profit - b.profit : b.profit - a.profit));
      items = items.slice((page - 1) * pageSize, page * pageSize);
    }

    return { items, total, page, pageSize };
  }

  /** Headline counts for the Employees page cards. Computed live rather than
   *  stored, so they can never drift from the underlying records. */
  async summary(companyId: string) {
    const employees = await this.prisma.client.employee.findMany({
      where: { companyId },
      select: { status: true, deleted: true, visa: true, employment: true, department: true },
    });

    const live = employees.filter((e) => e.deleted === "NONE");
    // "Not required" is stored in the visa field for citizens and residents,
    // so a non-empty value doesn't mean the person is actually on a visa.
    const NON_VISA_VALUES = ["not required", "n/a", "none", "usc", "citizen"];
    const withVisa = live.filter((e) => {
      const v = e.visa?.trim().toLowerCase();
      return !!v && !NON_VISA_VALUES.includes(v);
    });

    // Group visa types so the card can show the most common one.
    const visaCounts = new Map<string, number>();
    withVisa.forEach((e) => {
      const key = e.visa!.trim();
      visaCounts.set(key, (visaCounts.get(key) ?? 0) + 1);
    });
    const topVisa = [...visaCounts.entries()].sort((a, b) => b[1] - a[1])[0];

    // Departments in use, for the directory's filter chips.
    const deptCounts = new Map<string, number>();
    live.forEach((e) => deptCounts.set(e.department, (deptCounts.get(e.department) ?? 0) + 1));

    return {
      total: live.length,
      active: live.filter((e) => e.status === "ACTIVE").length,
      inactive: live.filter((e) => e.status === "INACTIVE").length,
      deleted: employees.filter((e) => e.deleted !== "NONE").length,
      onVisa: withVisa.length,
      topVisaType: topVisa ? topVisa[0] : null,
      topVisaCount: topVisa ? topVisa[1] : 0,
      departments: [...deptCounts.entries()]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    };
  }

  async findOne(companyId: string, id: string) {
    const employee = await this.prisma.client.employee.findFirst({
      where: { id, companyId },
      include: { payrollRecords: { where: FINALIZED_PAYROLL }, expenseRecords: { where: OPERATING_EXPENSE }, revenueRecords: true },
    });
    if (!employee) throw new NotFoundException("Employee not found.");
    const payrollCost = employee.payrollRecords.reduce((s, p) => s + Number(p.payrollExpense), 0);
    const expenseCost = employee.expenseRecords.reduce((s, x) => s + Number(x.amount), 0);
    const revenue = employee.revenueRecords.reduce((s, r) => s + Number(r.revenueAmount), 0);
    const profit = revenue - payrollCost - expenseCost;
    const { cashSurplus } = employeeCashSurplus(
      employee.revenueRecords.reduce((s, r) => s + toCents(r.amountReceived), 0),
      employee.payrollRecords.reduce((s, p) => s + toCents(p.payrollExpense), 0),
    );

    // Billed vs collected. Each revenue record is one invoice line for this
    // employee; several lines can share an invoice number.
    const invoiceTotal = revenue;
    const invoiceCount = new Set(employee.revenueRecords.map((r) => r.invoiceNumber)).size;
    const paymentsReceived = employee.revenueRecords.reduce((s, r) => s + Number(r.amountReceived), 0);
    const outstanding = employee.revenueRecords.reduce((s, r) => s + Number(r.outstandingAmount), 0);

    // Month-over-month movement for the profile's headline cards. Compares the
    // trailing 30 days against the 30 before that.
    const now = new Date();
    const thisPeriodStart = new Date(now.getTime() - 30 * 86_400_000);
    const lastPeriodStart = new Date(now.getTime() - 60 * 86_400_000);

    const inRange = (d: Date | null | undefined, from: Date, to: Date) =>
      !!d && d >= from && d < to;

    const sumBy = <T>(rows: T[], amount: (r: T) => number, date: (r: T) => Date | null | undefined,
                      from: Date, to: Date) =>
      rows.filter((r) => inRange(date(r), from, to)).reduce((acc, r) => acc + amount(r), 0);

    const payrollThis = sumBy(employee.payrollRecords, (r) => Number(r.payrollExpense), (r) => r.payrollDate, thisPeriodStart, now);
    const payrollLast = sumBy(employee.payrollRecords, (r) => Number(r.payrollExpense), (r) => r.payrollDate, lastPeriodStart, thisPeriodStart);
    const revenueThis = sumBy(employee.revenueRecords, (r) => Number(r.amountReceived), (r) => r.invoiceDate, thisPeriodStart, now);
    const revenueLast = sumBy(employee.revenueRecords, (r) => Number(r.amountReceived), (r) => r.invoiceDate, lastPeriodStart, thisPeriodStart);
    const invoicedThis = sumBy(employee.revenueRecords, (r) => Number(r.revenueAmount), (r) => r.invoiceDate, thisPeriodStart, now);
    const invoicedLast = sumBy(employee.revenueRecords, (r) => Number(r.revenueAmount), (r) => r.invoiceDate, lastPeriodStart, thisPeriodStart);
    const receivedThis = sumBy(employee.revenueRecords, (r) => Number(r.amountReceived), (r) => r.receivedDate, thisPeriodStart, now);
    const receivedLast = sumBy(employee.revenueRecords, (r) => Number(r.amountReceived), (r) => r.receivedDate, lastPeriodStart, thisPeriodStart);
    const expenseThis = sumBy(employee.expenseRecords, (r) => Number(r.amount), (r) => r.expenseDate, thisPeriodStart, now);
    const expenseLast = sumBy(employee.expenseRecords, (r) => Number(r.amount), (r) => r.expenseDate, lastPeriodStart, thisPeriodStart);

    // Returns null rather than a misleading percentage when there is no prior
    // period to compare against.
    const delta = (current: number, previous: number) =>
      previous === 0 ? null : ((current - previous) / Math.abs(previous)) * 100;

    const profitThis = revenueThis - payrollThis - expenseThis;
    const profitLast = revenueLast - payrollLast - expenseLast;

    // Never send a full SSN to the client — the UI only ever needs last-4.
    const { ssn, ...rest } = employee;
    return {
      ...rest,
      ssnMasked: this.encryption.mask(ssn),
      payrollCost, expenseCost, revenue, profit,
      invoiceTotal, invoiceCount, paymentsReceived, outstanding, cashSurplus,
      trends: {
        payroll: delta(payrollThis, payrollLast),
        revenue: delta(revenueThis, revenueLast),
        profit: delta(profitThis, profitLast),
        invoices: delta(invoicedThis, invoicedLast),
        payments: delta(receivedThis, receivedLast),
      },
    };
  }

  /** Payments received minus payroll cost for one employee, optionally over a
   *  date range (see common/cash-surplus.ts for the rules). Also returns the
   *  two halves of that payroll cost the profile breaks out: pay to the
   *  employee and employer liability, both from finalized payroll by pay date. */
  async cashSurplus(companyId: string, id: string, query: { from?: string; to?: string }) {
    const range = parseRange(query.from, query.to);
    const employee = await this.prisma.client.employee.findFirst({
      where: { id, companyId },
      select: {
        payrollRecords: {
          where: FINALIZED_PAYROLL,
          select: {
            payrollExpense: true, payrollDate: true,
            tax: true, insurance: true, retirement: true, otherDeductions: true, netPay: true,
            employerLiability: true,
          },
        },
        revenueRecords: {
          select: {
            id: true, amountReceived: true, receivedDate: true,
            vendorInvoiceLine: {
              select: {
                id: true,
                invoice: {
                  select: {
                    lines: { select: { id: true, lineAmount: true, createdAt: true } },
                    payments: { select: { amount: true, paymentDate: true, createdAt: true } },
                  },
                },
              },
            },
          },
        },
      },
    });
    if (!employee) throw new NotFoundException("Employee not found.");

    const payroll = employee.payrollRecords.filter((p) => inRange(p.payrollDate, range));
    const sum = (amount: (p: (typeof payroll)[number]) => unknown[]) =>
      payroll.reduce((s, p) => s + amount(p).reduce<number>((t, v) => t + toCents(v), 0), 0);
    const payrollCents = sum((p) => [p.payrollExpense]);
    return {
      ...range,
      ...employeeCashSurplus(receivedCents(employee.revenueRecords, range), payrollCents),
      // Everything paid out on the employee's behalf: tax withheld + employee
      // deductions (insurance, retirement, other) + net pay. Employer taxes are excluded.
      totalPay: fromCents(sum((p) => [p.tax, p.insurance, p.retirement, p.otherDeductions, p.netPay])),
      // Employer-side taxes and contributions only. Employee withholdings and
      // other employer costs are not part of it.
      employerLiability: fromCents(sum((p) => [p.employerLiability])),
    };
  }

  // ------------------------------ Documents ------------------------------

  async listDocuments(companyId: string, employeeId: string) {
    await this.assertExists(companyId, employeeId);
    return this.prisma.client.employeeDocument.findMany({
      where: { employeeId },
      orderBy: { createdAt: "desc" },
    });
  }

  async addDocument(
    companyId: string, actorId: string, employeeId: string,
    doc: { docType: string; fileName: string; s3Key: string; sizeBytes?: number },
  ) {
    const employee = await this.assertExists(companyId, employeeId);
    const record = await this.prisma.client.employeeDocument.create({
      data: { employeeId, ...doc, uploadedById: actorId },
    });
    await this.recordActivity(employeeId, actorId, "Document uploaded", `${doc.docType}: ${doc.fileName}`);
    await this.auditService.log({
      companyId, userId: actorId, action: "Document uploaded", module: "Employees",
      details: `${doc.fileName} for ${employee.name}`,
    });
    return record;
  }

  async setDocumentStatus(companyId: string, actorId: string, employeeId: string, docId: string, status: string) {
    await this.assertExists(companyId, employeeId);
    const doc = await this.prisma.client.employeeDocument.findUnique({ where: { id: docId } });
    if (!doc || doc.employeeId !== employeeId) throw new NotFoundException("Document not found.");

    const updated = await this.prisma.client.employeeDocument.update({
      where: { id: docId },
      data: { status: status as any },
    });
    await this.recordActivity(employeeId, actorId, "Document reviewed", `${doc.fileName} marked ${status.toLowerCase()}`);
    return updated;
  }

  async findDocument(companyId: string, employeeId: string, docId: string) {
    await this.assertExists(companyId, employeeId);
    const doc = await this.prisma.client.employeeDocument.findUnique({ where: { id: docId } });
    if (!doc || doc.employeeId !== employeeId) throw new NotFoundException("Document not found.");
    return doc;
  }

  async deleteDocument(companyId: string, actorId: string, employeeId: string, docId: string) {
    const doc = await this.findDocument(companyId, employeeId, docId);
    await this.prisma.client.employeeDocument.delete({ where: { id: docId } });
    await this.recordActivity(employeeId, actorId, "Document removed", doc.fileName);
    return { deleted: true };
  }

  // ------------------------------ Activity ------------------------------

  async listActivity(companyId: string, employeeId: string, take = 50) {
    await this.assertExists(companyId, employeeId);
    return this.prisma.client.employeeActivity.findMany({
      where: { employeeId },
      orderBy: { createdAt: "desc" },
      take,
    });
  }

  /** Append-only; failures are swallowed so a logging problem can never block
   *  the operation the user actually asked for. */
  private async recordActivity(employeeId: string, actorId: string, action: string, details?: string) {
    try {
      const actor = await this.prisma.client.user.findUnique({
        where: { id: actorId }, select: { email: true },
      });
      await this.prisma.client.employeeActivity.create({
        data: { employeeId, actorId, actorName: actor?.email ?? null, action, details },
      });
    } catch {
      // intentionally ignored
    }
  }


  async create(companyId: string, actorId: string, dto: UpsertEmployeeDto) {
    const employee = await this.prisma.client.employee.create({
      data: {
        companyId,
        employeeCode: dto.employeeCode,
        name: dto.name,
        initials: initialsOf(dto.name),
        gender: dto.gender,
        dob: dto.dob ? new Date(dto.dob) : null,
        ssn: this.encryption.encrypt(dto.ssn),
        title: dto.title,
        department: dto.department,
        employment: dto.employment,
        email: dto.email,
        phone: dto.phone,
        address: dto.address,
        workLocation: dto.workLocation,
        workMode: dto.workMode ?? "ONSITE",
        startDate: new Date(dto.startDate),
        status: dto.status,
        annualSalary: dto.annualSalary ?? 0,
        visa: dto.visa,
        emergencyContact: dto.emergencyContact,
        hourlyRate: dto.hourlyRate,
        vendorRate: dto.vendorRate,
      },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Created", module: "Employees", details: `Created employee ${employee.name} (${employee.employeeCode})` });
    await this.recordActivity(employee.id, actorId, "Employee created", `${employee.name} (${employee.employeeCode})`);
    return employee;
  }

  async update(companyId: string, actorId: string, id: string, dto: UpsertEmployeeDto) {
    const before = await this.assertExists(companyId, id);
    const changes = describeEmployeeChanges(before, { ...dto });
    const employee = await this.prisma.client.employee.update({
      where: { id },
      data: {
        employeeCode: dto.employeeCode,
        name: dto.name,
        initials: initialsOf(dto.name),
        gender: dto.gender,
        dob: dto.dob ? new Date(dto.dob) : null,
        // An empty SSN on update means "leave it alone", not "erase it".
        ...(dto.ssn ? { ssn: this.encryption.encrypt(dto.ssn) } : {}),
        title: dto.title,
        department: dto.department,
        employment: dto.employment,
        email: dto.email,
        phone: dto.phone,
        address: dto.address,
        workLocation: dto.workLocation,
        workMode: dto.workMode ?? "ONSITE",
        startDate: new Date(dto.startDate),
        status: dto.status,
        annualSalary: dto.annualSalary,
        visa: dto.visa,
        emergencyContact: dto.emergencyContact,
        hourlyRate: dto.hourlyRate,
        vendorRate: dto.vendorRate,
      },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Updated", module: "Employees", details: `Updated employee ${employee.name} (${employee.employeeCode})` });
    // Each saved section shows in the profile's history with what changed.
    if (changes.length) await this.recordActivity(id, actorId, "Profile updated", changes.join("; "));
    return employee;
  }

  async relatedRecordCounts(companyId: string, id: string) {
    await this.assertExists(companyId, id);
    const [payroll, expenses, revenue, reports] = await Promise.all([
      this.prisma.client.payrollRecord.count({ where: { employeeId: id } }),
      this.prisma.client.expenseRecord.count({ where: { employeeId: id } }),
      this.prisma.client.revenueRecord.count({ where: { employeeId: id } }),
      this.prisma.client.report.count({ where: { employeeId: id } }),
    ]);
    return { payroll, expenses, revenue, reports, hasRelated: payroll + expenses + revenue + reports > 0 };
  }

  /** Mirrors openEmployeeDeleteDialog()/executeDelete() from the old app:
   *  - soft: mark deleted, keep everything.
   *  - permanent + no related records: hard-delete the row.
   *  - permanent + related records + relatedMode "cascade": delete related
   *    records too, then hard-delete the employee.
   *  - permanent + related records + relatedMode "keep": can't truly remove
   *    the row without orphaning FKs, so it's marked deleted=PERMANENT
   *    (shown as "[Deleted Employee]" in the UI) while data is retained. */
  async delete(companyId: string, actorId: string, id: string, dto: DeleteEmployeeDto) {
    const employee = await this.assertExists(companyId, id);
    const reasonText = dto.reason === "Other" ? dto.reasonOther ?? "Other" : dto.reason;

    if (dto.type === "soft") {
      await this.prisma.client.employee.update({
        where: { id },
        data: { deleted: DeletionState.SOFT, deletionReason: reasonText, deletedAt: new Date() },
      });
      await this.auditService.log({ companyId, userId: actorId, action: "Soft-Deleted", module: "Employees", details: `${employee.name}: ${reasonText}` });
      return { mode: "soft" };
    }

    const counts = await this.relatedRecordCounts(companyId, id);
    if (!counts.hasRelated) {
      await this.prisma.client.employee.delete({ where: { id } });
      await this.auditService.log({ companyId, userId: actorId, action: "Permanently Deleted", module: "Employees", details: `${employee.name}: ${reasonText}` });
      return { mode: "permanent-removed" };
    }

    if (dto.relatedMode === "cascade") {
      // Invoiced hours and their revenue belong to a vendor invoice; deleting
      // them here would leave the invoice and its totals disagreeing.
      const invoiced = await this.prisma.client.vendorInvoiceLine.count({ where: { timesheet: { employeeId: id } } });
      if (invoiced > 0) {
        throw new BadRequestException(
          `${employee.name} has hours billed on vendor invoices, so their records can't be deleted. Keep the records instead.`,
        );
      }
      await this.prisma.client.$transaction([
        this.prisma.client.payrollRecord.deleteMany({ where: { employeeId: id } }),
        this.prisma.client.expenseRecord.deleteMany({ where: { employeeId: id } }),
        this.prisma.client.revenueRecord.deleteMany({ where: { employeeId: id } }),
        this.prisma.client.report.updateMany({ where: { employeeId: id }, data: { employeeId: null } }),
        this.prisma.client.employee.delete({ where: { id } }),
      ]);
      await this.auditService.log({ companyId, userId: actorId, action: "Permanently Deleted (cascade)", module: "Employees", details: `${employee.name}: ${reasonText}` });
      return { mode: "permanent-removed" };
    }

    // relatedMode === "keep" (or unspecified with related records present)
    await this.prisma.client.employee.update({
      where: { id },
      data: { deleted: DeletionState.PERMANENT, deletionReason: reasonText, deletedAt: new Date() },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Marked Permanently Deleted (records kept)", module: "Employees", details: `${employee.name}: ${reasonText}` });
    return { mode: "permanent-kept" };
  }

  async bulkDelete(companyId: string, actorId: string, ids: string[], dto: DeleteEmployeeDto) {
    const results = [];
    for (const id of ids) {
      results.push(await this.delete(companyId, actorId, id, dto));
    }
    return results;
  }

  async restore(companyId: string, actorId: string, id: string) {
    const employee = await this.assertExists(companyId, id);
    if (employee.deleted === DeletionState.NONE) throw new BadRequestException("Employee is not deleted.");
    await this.prisma.client.employee.update({
      where: { id },
      data: { deleted: DeletionState.NONE, deletionReason: null, deletedAt: null },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Restored", module: "Employees", details: employee.name });
    return { restored: true };
  }

  private async assertExists(companyId: string, id: string) {
    const employee = await this.prisma.client.employee.findFirst({ where: { id, companyId } });
    if (!employee) throw new NotFoundException("Employee not found.");
    return employee;
  }
}

function initialsOf(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}
