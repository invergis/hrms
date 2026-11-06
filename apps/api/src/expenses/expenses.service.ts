import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuditService } from "../audit/audit.service";
import { UpsertExpenseDto } from "./dto/expense.dto";
import { Prisma } from "@prisma/client";
import { FINALIZED_PAYROLL, PAYROLL_EXPENSE_CATEGORIES, payrollFigures } from "../payroll/payroll.calc";

const RESERVED_CATEGORIES: readonly string[] = Object.values(PAYROLL_EXPENSE_CATEGORIES);
const PAYROLL_MANAGED = "This expense comes from payroll. Change it on the payroll record.";

export interface ListExpensesQuery {
  search?: string;
  department?: string;
  employeeId?: string;
  category?: string;
  approvalStatus?: string;
  sort?: "newest" | "oldest" | "amountHigh" | "amountLow";
  page?: number;
  pageSize?: number;
}

@Injectable()
export class ExpensesService {
  constructor(private prisma: PrismaService, private auditService: AuditService) {}

  async list(companyId: string, query: ListExpensesQuery) {
    const { search, department, employeeId, category, approvalStatus, sort = "newest", page = 1, pageSize = 10 } = query;

    const where: Prisma.ExpenseRecordWhereInput = {
      companyId,
      ...(department ? { department } : {}),
      ...(employeeId ? { employeeId } : {}),
      ...(category ? { category } : {}),
      ...(approvalStatus ? { approvalStatus: approvalStatus as any } : {}),
      ...(search
        ? {
            OR: [
              { expenseCode: { contains: search, mode: "insensitive" } },
              { vendor: { contains: search, mode: "insensitive" } },
              { employee: { name: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.ExpenseRecordOrderByWithRelationInput =
      sort === "oldest" ? { expenseDate: "asc" }
      : sort === "amountHigh" ? { amount: "desc" }
      : sort === "amountLow" ? { amount: "asc" }
      : { expenseDate: "desc" };

    const [total, items] = await Promise.all([
      this.prisma.client.expenseRecord.count({ where }),
      this.prisma.client.expenseRecord.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          employee: { select: { id: true, name: true, initials: true } },
          payrollRecord: { select: { id: true, payrollCode: true, status: true } },
        },
      }),
    ]);

    return { items, total, page, pageSize };
  }

  async summary(companyId: string) {
    const [all, payroll] = await Promise.all([
      this.prisma.client.expenseRecord.findMany({ where: { companyId } }),
      this.prisma.client.payrollRecord.findMany({ where: { employee: { companyId }, ...FINALIZED_PAYROLL } }),
    ]);
    // Voided rows stay listed for the audit trail but are no longer expenses.
    const records = all.filter((r) => r.approvalStatus !== "VOIDED");
    const total = records.reduce((s, r) => s + Number(r.amount), 0);
    const byComponent = (component: string) =>
      records.filter((r) => r.payrollComponent === component).reduce((s, r) => s + Number(r.amount), 0);
    const pending = records.filter((r) => r.approvalStatus === "PENDING");
    const approved = records.filter((r) => r.approvalStatus === "APPROVED");
    const paid = records.filter((r) => r.approvalStatus === "PAID");
    return {
      totalAmount: total,
      recordCount: records.length,
      pendingCount: pending.length,
      pendingAmount: pending.reduce((s, r) => s + Number(r.amount), 0),
      approvedCount: approved.length,
      paidAmount: paid.reduce((s, r) => s + Number(r.amount), 0),
      payrollCompensation: byComponent("EMPLOYEE_COMPENSATION"),
      employerLiability: byComponent("EMPLOYER_LIABILITY"),
      otherEmployerCosts: byComponent("OTHER_EMPLOYER_COST"),
      operatingExpenses: records.filter((r) => !r.payrollRecordId).reduce((s, r) => s + Number(r.amount), 0),
      // From the payroll records, which know about part-paid balances.
      employerLiabilityUnpaid: payroll.reduce((s, p) => s + payrollFigures(p).employerBalance, 0),
    };
  }

  async findOne(companyId: string, id: string) {
    const record = await this.prisma.client.expenseRecord.findFirst({
      where: { id, companyId },
      include: {
        employee: { select: { id: true, name: true, initials: true } },
        payrollRecord: { select: { id: true, payrollCode: true, status: true } },
      },
    });
    if (!record) throw new NotFoundException("Expense record not found.");
    return record;
  }

  async create(companyId: string, actorId: string, dto: UpsertExpenseDto) {
    assertNotReservedCategory(dto.category);
    if (dto.employeeId) await this.assertEmployeeInCompany(companyId, dto.employeeId);
    const record = await this.prisma.client.expenseRecord.create({
      data: {
        expenseCode: dto.expenseCode || `EX-${Date.now().toString().slice(-6)}`,
        companyId,
        employeeId: dto.employeeId ?? null,
        department: dto.department,
        category: dto.category,
        vendor: dto.vendor,
        amount: dto.amount,
        currency: dto.currency ?? "USD",
        approvalStatus: dto.approvalStatus,
        approvedById: dto.approvalStatus !== "PENDING" ? actorId : null,
        paymentMethod: dto.paymentMethod ?? "COMPANY_CARD",
        expenseDate: new Date(dto.expenseDate),
        project: dto.project,
        client: dto.client,
        description: dto.description,
        notes: dto.notes,
        receiptS3Key: dto.receiptS3Key,
      },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Created", module: "Expenses", details: `Created expense ${record.expenseCode}` });
    return record;
  }

  async update(companyId: string, actorId: string, id: string, dto: UpsertExpenseDto) {
    assertNotReservedCategory(dto.category);
    await this.assertManual(companyId, id);
    if (dto.employeeId) await this.assertEmployeeInCompany(companyId, dto.employeeId);
    const record = await this.prisma.client.expenseRecord.update({
      where: { id },
      data: {
        employeeId: dto.employeeId ?? null,
        department: dto.department,
        category: dto.category,
        vendor: dto.vendor,
        amount: dto.amount,
        currency: dto.currency ?? "USD",
        approvalStatus: dto.approvalStatus,
        approvedById: dto.approvalStatus !== "PENDING" ? actorId : null,
        paymentMethod: dto.paymentMethod ?? "COMPANY_CARD",
        expenseDate: new Date(dto.expenseDate),
        project: dto.project,
        client: dto.client,
        description: dto.description,
        notes: dto.notes,
        ...(dto.receiptS3Key ? { receiptS3Key: dto.receiptS3Key } : {}),
      },
    });
    await this.auditService.log({ companyId, userId: actorId, action: "Updated", module: "Expenses", details: `Updated expense ${record.expenseCode}` });
    return record;
  }

  /** Quick approve/reject action from the list, mirroring the original app's
   *  inline approval buttons. */
  async setApproval(companyId: string, actorId: string, id: string, approvalStatus: "APPROVED" | "REJECTED" | "PAID") {
    const existing = await this.assertManual(companyId, id);
    const record = await this.prisma.client.expenseRecord.update({
      where: { id },
      data: { approvalStatus, approvedById: actorId },
    });
    await this.auditService.log({ companyId, userId: actorId, action: approvalStatus === "APPROVED" ? "Approved" : approvalStatus === "REJECTED" ? "Rejected" : "Marked paid", module: "Expenses", details: existing.expenseCode });
    return record;
  }

  async delete(companyId: string, actorId: string, id: string) {
    const record = await this.assertManual(companyId, id);
    await this.prisma.client.expenseRecord.delete({ where: { id } });
    await this.auditService.log({ companyId, userId: actorId, action: "Deleted", module: "Expenses", details: `Deleted expense ${record.expenseCode}` });
    return { deleted: true };
  }

  private async assertExists(companyId: string, id: string) {
    const record = await this.prisma.client.expenseRecord.findFirst({ where: { id, companyId } });
    if (!record) throw new NotFoundException("Expense record not found.");
    return record;
  }

  /** Payroll-linked rows are written only by syncPayrollExpenses. Editing one
   *  here would break its match with the payroll record it mirrors. */
  private async assertManual(companyId: string, id: string) {
    const record = await this.assertExists(companyId, id);
    if (record.payrollRecordId) throw new BadRequestException(PAYROLL_MANAGED);
    return record;
  }

  private async assertEmployeeInCompany(companyId: string, employeeId: string) {
    const employee = await this.prisma.client.employee.findFirst({ where: { id: employeeId, companyId } });
    if (!employee) throw new NotFoundException("Employee not found.");
    return employee;
  }
}

function assertNotReservedCategory(category: string) {
  if (RESERVED_CATEGORIES.includes(category)) {
    throw new BadRequestException(`"${category}" is used for payroll expenses, which are created from payroll.`);
  }
}
